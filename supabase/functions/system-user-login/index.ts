import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.0";

const corsHeaders={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const respond=(body:Record<string,unknown>,status=200)=>new Response(JSON.stringify(body),{status,headers:{...corsHeaders,"Content-Type":"application/json","Cache-Control":"no-store"}});
const genericFailure=()=>respond({ok:false,code:"invalid_credentials"},401);

Deno.serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:corsHeaders});
 if(req.method!=="POST")return respond({ok:false,code:"method"},405);
 let raw:string;
 try{raw=await req.text();}catch{return respond({ok:false,code:"invalid"},400);}
 if(raw.length>4096)return respond({ok:false,code:"invalid"},413);
 let input:Record<string,unknown>;
 try{input=JSON.parse(raw);}catch{return respond({ok:false,code:"invalid"},400);}
 const identifier=typeof input.identifier==="string"?input.identifier.trim().toLowerCase():"";
 const password=typeof input.password==="string"?input.password:"";
 if(!identifier||identifier.length>254||!password||new TextEncoder().encode(password).length>72)return genericFailure();

 const url=Deno.env.get("SUPABASE_URL");
 const serviceKey=Deno.env.get("SUPABASE_SECRET_KEY")||Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 const publicKey=Deno.env.get("SUPABASE_ANON_KEY")||Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
 if(!url||!serviceKey||!publicKey)return respond({ok:false,code:"server_config"},500);

 const admin=createClient(url,serviceKey,{auth:{autoRefreshToken:false,persistSession:false}});
 const auth=createClient(url,publicKey,{auth:{autoRefreshToken:false,persistSession:false}});
 let email=identifier;
 if(!identifier.includes("@")){
  if(!/^[a-z0-9][a-z0-9._-]{2,29}$/.test(identifier))return genericFailure();
  const {data:account,error:lookupError}=await admin.from("system_users")
   .select("email,is_active").eq("username",identifier).maybeSingle();
  if(lookupError||!account||!account.is_active)return genericFailure();
  email=account.email;
 }else if(!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(identifier)){
  return genericFailure();
 }

 const {data:authData,error:authError}=await auth.auth.signInWithPassword({email,password});
 if(authError||!authData.session||!authData.user)return genericFailure();

 const {data:profile,error:profileError}=await admin.from("system_users")
  .select("is_active").eq("id",authData.user.id).maybeSingle();
 if(profileError||!profile||!profile.is_active){
  await auth.auth.signOut();
  return genericFailure();
 }
 return respond({ok:true,session:{
  access_token:authData.session.access_token,
  refresh_token:authData.session.refresh_token
 }});
});
