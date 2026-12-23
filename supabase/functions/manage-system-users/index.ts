import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.0";

const corsHeaders={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const respond=(body:Record<string,unknown>,status=200)=>new Response(JSON.stringify(body),{status,headers:{...corsHeaders,"Content-Type":"application/json"}});
type Role="ADMIN"|"MODERATOR";
type Assignment={role:{code:Role}|null};
function roleOf(value:{user_roles:Assignment[]|Assignment|null}):Role|null{
 const rows=Array.isArray(value.user_roles)?value.user_roles:value.user_roles?[value.user_roles]:[];
 return rows.map(row=>row.role?.code).find((role):role is Role=>role==="ADMIN"||role==="MODERATOR")||null;
}
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:corsHeaders});
 if(req.method!=="POST")return respond({ok:false,code:"method"},405);
 const authorization=req.headers.get("Authorization");
 if(!authorization?.startsWith("Bearer "))return respond({ok:false,code:"unauthorized"},401);
 const url=Deno.env.get("SUPABASE_URL")!,serviceKey=Deno.env.get("SUPABASE_SECRET_KEY")||Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!serviceKey)return respond({ok:false,code:"server_config"},500);
 const admin=createClient(url,serviceKey,{auth:{autoRefreshToken:false,persistSession:false}});
 const token=authorization.slice(7);
 const {data:authData,error:authError}=await admin.auth.getUser(token);
 if(authError||!authData.user)return respond({ok:false,code:"unauthorized"},401);
 const actorId=authData.user.id;
 const {data:actor,error:actorError}=await admin.from("system_users").select("id,is_active,user_roles!user_roles_user_id_fkey(role:roles(code))").eq("id",actorId).maybeSingle();
 if(actorError||!actor||!actor.is_active)return respond({ok:false,code:"forbidden"},403);
 const actorRole=roleOf(actor as unknown as {user_roles:Assignment[]|Assignment|null});
 if(!actorRole)return respond({ok:false,code:"forbidden"},403);
 let input:Record<string,unknown>;try{input=await req.json();}catch{return respond({ok:false,code:"invalid"},400);}
 const action=input.action;
 const audit=async(targetId:string,verb:string,details:Record<string,unknown>)=>{
  const {error}=await admin.from("system_user_audit_logs").insert({actor_user_id:actorId,target_user_id:targetId,action:verb,details});
  if(error)console.error("Account audit event could not be saved",error);
 };
 if(action==="list"){
  if(actorRole!=="ADMIN")return respond({ok:false,code:"forbidden"},403);
  const {data:users,error}=await admin.from("system_users").select("id,email,username,display_name,is_active,created_at,user_roles!user_roles_user_id_fkey(role:roles(code))").order("created_at",{ascending:false});
  if(error)return respond({ok:false,code:"list_failed"},500);
  return respond({ok:true,users:users||[]});
 }
 if(action==="create"){
  const email=typeof input.email==="string"?input.email.trim().toLowerCase():"";
  const username=typeof input.username==="string"?input.username.trim().toLowerCase():"";
  const displayName=typeof input.display_name==="string"?input.display_name.trim():"";
  const password=typeof input.password==="string"?input.password:"";
  const requestedRole=input.role;
  if(!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)||email.length>254||
     !/^[a-z0-9][a-z0-9._-]{2,29}$/.test(username)||
     displayName.length<2||displayName.length>100||password.length<12||new TextEncoder().encode(password).length>72||
     !(requestedRole==="ADMIN"||requestedRole==="MODERATOR"))return respond({ok:false,code:"invalid"},400);
  if(actorRole!=="ADMIN")return respond({ok:false,code:"forbidden"},403);
  const {data:existingUsername,error:usernameLookupError}=await admin.from("system_users").select("id").eq("username",username).maybeSingle();
  if(usernameLookupError)return respond({ok:false,code:"lookup_failed"},500);
  if(existingUsername)return respond({ok:false,code:"username_taken"},409);
  const {data:roleRow,error:roleError}=await admin.from("roles").select("id").eq("code",requestedRole).single();
  if(roleError||!roleRow)return respond({ok:false,code:"role_missing"},500);

  const {data:created,error:createError}=await admin.auth.admin.createUser({
   email,password,email_confirm:true,user_metadata:{display_name:displayName,username}
  });
  if(createError){
   const usernameTaken=/system_users_username_uq|username/i.test(createError.message);
   const duplicate=/already|registered|exists|duplicate/i.test(createError.message);
   return respond({ok:false,code:usernameTaken?"username_taken":duplicate?"duplicate":"create_failed"},usernameTaken||duplicate?409:400);
  }
  const newUserId=created.user.id;
  const rollback=async()=>{const {error}=await admin.auth.admin.deleteUser(newUserId);if(error)console.error("Account creation rollback failed",error);};
  const {error:profileError}=await admin.from("system_users")
   .update({display_name:displayName,email,username,created_by:actorId})
   .eq("id",newUserId);
  if(profileError){await rollback();if(profileError.code==="23505")return respond({ok:false,code:"username_taken"},409);return respond({ok:false,code:"profile_failed"},500);}
  const {error:clearError}=await admin.from("user_roles").delete().eq("user_id",newUserId);
  if(clearError){await rollback();return respond({ok:false,code:"role_failed"},500);}
  const {error:assignError}=await admin.from("user_roles").insert({user_id:newUserId,role_id:roleRow.id,assigned_by:actorId});
  if(assignError){await rollback();return respond({ok:false,code:"role_failed"},500);}
  await audit(newUserId,"ACCOUNT_CREATED",{email,username,role:requestedRole});
  return respond({ok:true,user_id:newUserId});
 }
 if(action==="delete"){
  if(actorRole!=="ADMIN")return respond({ok:false,code:"forbidden"},403);
  const targetId=typeof input.user_id==="string"?input.user_id:"";
  if(!/^[0-9a-f-]{36}$/i.test(targetId)||targetId===actorId)return respond({ok:false,code:"invalid_target"},400);
  const {data:target,error:targetError}=await admin.from("system_users").select("id,is_active,user_roles!user_roles_user_id_fkey(role:roles(code))").eq("id",targetId).maybeSingle();
  if(targetError||!target)return respond({ok:false,code:"not_found"},404);
  const targetRole=roleOf(target as unknown as {user_roles:Assignment[]|Assignment|null});
  if(!targetRole)return respond({ok:false,code:"invalid_target"},400);
  if(targetRole==="ADMIN"&&target.is_active){
   const {data:all,error:allError}=await admin.from("system_users").select("id,is_active,user_roles!user_roles_user_id_fkey(role:roles(code))");
   if(allError)return respond({ok:false,code:"lookup_failed"},500);
   const admins=(all||[]).filter(row=>row.is_active&&roleOf(row as unknown as {user_roles:Assignment[]|Assignment|null})==="ADMIN");
   if(admins.length<=1)return respond({ok:false,code:"last_admin"},409);
  }
  const {data:roleRow,error:roleLookupError}=await admin.from("roles").select("id").eq("code",targetRole).single();
  if(roleLookupError||!roleRow)return respond({ok:false,code:"role_missing"},500);
  await audit(targetId,"ACCOUNT_DELETED",{role:targetRole});
  const {error:assignmentDeleteError}=await admin.from("user_roles").delete().eq("user_id",targetId);
  if(assignmentDeleteError)return respond({ok:false,code:"role_failed"},500);
  const {error:deleteError}=await admin.auth.admin.deleteUser(targetId);
  if(deleteError){
   const {error:restoreError}=await admin.from("user_roles").insert({user_id:targetId,role_id:roleRow.id});
   if(restoreError)console.error("Could not restore staff role after failed account deletion",restoreError);
   console.error("System account deletion failed",deleteError);
   return respond({ok:false,code:"delete_failed"},400);
  }
  return respond({ok:true});
 }
 if(action==="role"||action==="active"){
  if(actorRole!=="ADMIN")return respond({ok:false,code:"forbidden"},403);
  const targetId=typeof input.user_id==="string"?input.user_id:"";
  if(!/^[0-9a-f-]{36}$/i.test(targetId)||targetId===actorId)return respond({ok:false,code:"invalid_target"},400);
  const {data:target,error:targetError}=await admin.from("system_users").select("id,is_active,user_roles!user_roles_user_id_fkey(role:roles(code))").eq("id",targetId).maybeSingle();
  if(targetError||!target)return respond({ok:false,code:"not_found"},404);
  const targetRole=roleOf(target as unknown as {user_roles:Assignment[]|Assignment|null});
  if(action==="role"){
   const nextRole=input.role;
   if(!(nextRole==="ADMIN"||nextRole==="MODERATOR"))return respond({ok:false,code:"invalid"},400);
   if(targetRole==="ADMIN"&&nextRole!=="ADMIN"&&target.is_active){
    const {data:all,error:allError}=await admin.from("system_users").select("id,is_active,user_roles!user_roles_user_id_fkey(role:roles(code))");
    if(allError)return respond({ok:false,code:"lookup_failed"},500);
    const admins=(all||[]).filter(row=>row.is_active&&roleOf(row as unknown as {user_roles:Assignment[]|Assignment|null})==="ADMIN");
    if(admins.length<=1)return respond({ok:false,code:"last_admin"},409);
   }
   const {data:roleRow,error:roleError}=await admin.from("roles").select("id").eq("code",nextRole).single();
   if(roleError||!roleRow)return respond({ok:false,code:"role_missing"},500);
   const {error:deleteError}=await admin.from("user_roles").delete().eq("user_id",targetId);
   if(deleteError)return respond({ok:false,code:"role_failed"},500);
   const {error:insertError}=await admin.from("user_roles").insert({user_id:targetId,role_id:roleRow.id});
   if(insertError)return respond({ok:false,code:"role_failed"},500);
   await audit(targetId,"ACCOUNT_ROLE_CHANGED",{from:targetRole,to:nextRole});
   return respond({ok:true});
  }
  const nextActive=input.is_active===true||input.is_active==="true"?true:input.is_active===false||input.is_active==="false"?false:null;
  if(nextActive===null)return respond({ok:false,code:"invalid"},400);
  if(targetRole==="ADMIN"&&target.is_active&&!nextActive){
   const {data:all,error:allError}=await admin.from("system_users").select("id,is_active,user_roles!user_roles_user_id_fkey(role:roles(code))");
   if(allError)return respond({ok:false,code:"lookup_failed"},500);
   const admins=(all||[]).filter(row=>row.is_active&&roleOf(row as unknown as {user_roles:Assignment[]|Assignment|null})==="ADMIN");
   if(admins.length<=1)return respond({ok:false,code:"last_admin"},409);
  }
  const {error:updateError}=await admin.from("system_users").update({is_active:nextActive}).eq("id",targetId);
  if(updateError)return respond({ok:false,code:"status_failed"},500);
  await audit(targetId,nextActive?"ACCOUNT_ACTIVATED":"ACCOUNT_SUSPENDED",{is_active:nextActive});
  return respond({ok:true});
 }
 return respond({ok:false,code:"invalid_action"},400);
});
