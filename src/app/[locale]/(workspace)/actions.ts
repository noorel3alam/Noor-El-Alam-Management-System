"use server";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {requireUser} from "@/lib/auth";
import {revalidatePath} from "next/cache";
import {z} from "zod";
const localeSchema=z.enum(["en","ar"]);
export async function signOut(locale:string) {
 const safeLocale=locale==="ar"?"ar":"en";
 const supabase=await createClient();await supabase.auth.signOut();redirect("/"+safeLocale+"/login");
}
export async function updatePreferences(formData:FormData) {
 const locale=localeSchema.safeParse(formData.get("locale"));
 const preferredLocale=localeSchema.safeParse(formData.get("preferred_locale"));
 const preferredTheme=z.enum(["light","dark","system"]).safeParse(formData.get("preferred_theme"));
 if(!locale.success||!preferredLocale.success||!preferredTheme.success)redirect("/en/profile?error=validation");
 const {supabase,user}=await requireUser(locale.data);
 const {error}=await supabase.from("system_users").update({preferred_locale:preferredLocale.data,preferred_theme:preferredTheme.data}).eq("id",user.id);
 if(error){console.error("Unable to save user preferences.",error);redirect("/"+locale.data+"/profile?error=save");}
 redirect("/"+preferredLocale.data+"/profile?saved=1");
}
const memberSchema=z.object({
 member_number:z.string().trim().max(40).optional(),
 full_name:z.string().trim().min(1).max(100),
 preferred_name:z.string().trim().max(100).optional(),
 email:z.union([z.string().trim().email().max(254),z.literal("")]).optional(),
 job_title:z.string().trim().max(120).optional(),
 date_of_birth:z.string().optional(),
 national_id:z.string().trim().max(40).optional(),
 is_student:z.enum(["true","false"]).optional(),university:z.string().trim().max(180).optional(),college:z.string().trim().max(180).optional(),academic_department:z.string().trim().max(180).optional(),
 residence_governorate:z.string().trim().max(180).optional(),residence_city:z.string().trim().max(180).optional(),residence_address:z.string().trim().max(500).optional(),
 member_type:z.enum(["PERMANENT","TEMPORARY"]),
 status:z.enum(["ACTIVE","INACTIVE","SUSPENDED","FORMER_MEMBER","PENDING"]),
 joined_on:z.string().optional(),
 notes:z.string().trim().max(4000).optional(),
 phone_number:z.string().trim().max(40).optional()
});
const clean=(value:unknown)=>typeof value==="string"&&value.trim()?value.trim():null;
export async function createMember(formData:FormData) {
 const locale=localeSchema.parse(formData.get("locale"));
 const parsed=memberSchema.safeParse(Object.fromEntries(formData.entries()));
 if(!parsed.success)redirect("/"+locale+"/members?error=validation");
 const input=parsed.data,{supabase,user}=await requireUser(locale);
 const nameParts=input.full_name.trim().split(/\s+/).filter(Boolean);
 const firstName=nameParts.shift()||"",lastName=nameParts.join(" ");
 if(clean(input.national_id)){
  const {data:duplicate,error:duplicateError}=await supabase.from("members").select("id").eq("national_id",clean(input.national_id)!).is("archived_at",null).limit(1).maybeSingle();
  if(duplicateError){console.error("Member national ID check failed.",duplicateError);redirect("/"+locale+"/members?error=check");}
  if(duplicate)redirect("/"+locale+"/members?error=duplicate");
 }
 const {data,error}=await supabase.from("members").insert({
  first_name:firstName,middle_name:null,last_name:lastName,
  preferred_name:clean(input.preferred_name),email:clean(input.email),job_title:clean(input.job_title),date_of_birth:clean(input.date_of_birth),national_id:clean(input.national_id),
  is_student:input.is_student==="true",university:clean(input.university),college:clean(input.college),academic_department:clean(input.academic_department),
  residence_governorate:clean(input.residence_governorate),residence_city:clean(input.residence_city),residence_address:clean(input.residence_address),
  member_type:input.member_type,status:input.status,joined_on:clean(input.joined_on),notes:clean(input.notes)
 }).select("id").single();
 if(error||!data){console.error("Member creation failed.",error);redirect("/"+locale+"/members?error=save");}
 const photo=formData.get("profile_photo");
 if(photo instanceof File&&photo.size>0){
  const allowed:Record<string,string>={"image/jpeg":"jpg","image/png":"png","image/webp":"webp"};
  const extension=allowed[photo.type];
  if(!extension||photo.size>5*1024*1024)redirect("/"+locale+"/members?created=1&warning=photo");
  const path=data.id+"/"+crypto.randomUUID()+"."+extension;
  const {error:photoError}=await supabase.storage.from("member-photos").upload(path,photo,{upsert:true,contentType:photo.type,cacheControl:"3600"});
  if(photoError){console.error("Member photo upload failed.",photoError);redirect("/"+locale+"/members?created=1&warning=photo");}
  const {error:photoDbError}=await supabase.from("members").update({profile_photo_path:path}).eq("id",data.id);
  if(photoDbError){console.error("Member photo path could not be saved.",photoDbError);redirect("/"+locale+"/members?created=1&warning=photo");}
 }
 if(clean(input.phone_number)){
  const {error:phoneError}=await supabase.from("member_phones").insert({member_id:data.id,phone_number:input.phone_number,is_primary:true});
  if(phoneError){console.error("Member phone could not be saved.",phoneError);redirect("/"+locale+"/members?created=1&warning=phone");}
 }
 const departmentIds=[...new Set(formData.getAll("department_ids").filter((v):v is string=>typeof v==="string"&&z.string().uuid().safeParse(v).success))];
 if(departmentIds.length){
  const {error:departmentError}=await supabase.from("member_departments").insert(departmentIds.map(department_id=>({member_id:data.id,department_id})));
  if(departmentError)console.error("Member department assignments could not be saved.",departmentError);
 }
 if(input.status!=="ACTIVE")await supabase.from("member_status_history").insert({member_id:data.id,old_status:null,new_status:input.status,changed_by:user.id,reason:"Initial member status"});
 revalidatePath("/"+locale+"/members");revalidatePath("/"+locale+"/insights");
 redirect("/"+locale+"/members?created=1");
}
export async function updateMember(formData:FormData) {
 const locale=localeSchema.parse(formData.get("locale")),memberId=z.string().uuid().parse(formData.get("member_id"));
 const parsed=memberSchema.safeParse(Object.fromEntries(formData.entries()));
 if(!parsed.success)redirect("/"+locale+"/members/"+memberId+"?error=validation");
 const input=parsed.data,{supabase}=await requireUser(locale);
 const nameParts=input.full_name.trim().split(/\s+/).filter(Boolean);
 const firstName=nameParts.shift()||"",lastName=nameParts.join(" ");
 if(clean(input.national_id)){
  const {data:duplicate,error:duplicateError}=await supabase.from("members").select("id").eq("national_id",clean(input.national_id)!).neq("id",memberId).is("archived_at",null).limit(1).maybeSingle();
  if(duplicateError){console.error("Member national ID check failed.",duplicateError);redirect("/"+locale+"/members/"+memberId+"?error=check");}
  if(duplicate)redirect("/"+locale+"/members/"+memberId+"?error=duplicate");
 }
 const {error}=await supabase.from("members").update({
  first_name:firstName,middle_name:null,last_name:lastName,
  preferred_name:clean(input.preferred_name),email:clean(input.email),job_title:clean(input.job_title),date_of_birth:clean(input.date_of_birth),national_id:clean(input.national_id),
  is_student:input.is_student==="true",university:clean(input.university),college:clean(input.college),academic_department:clean(input.academic_department),
  residence_governorate:clean(input.residence_governorate),residence_city:clean(input.residence_city),residence_address:clean(input.residence_address),
  member_type:input.member_type,joined_on:clean(input.joined_on),notes:clean(input.notes),updated_at:new Date().toISOString()
 }).eq("id",memberId).is("archived_at",null);
 if(error){console.error("Member update failed.",error);redirect("/"+locale+"/members/"+memberId+"?error=save");}
 if(clean(input.phone_number)){
  const {data:phone}=await supabase.from("member_phones").select("id").eq("member_id",memberId).eq("is_primary",true).maybeSingle();
  if(phone)await supabase.from("member_phones").update({phone_number:input.phone_number}).eq("id",phone.id);
  else await supabase.from("member_phones").insert({member_id:memberId,phone_number:input.phone_number,is_primary:true});
 }
 revalidatePath("/"+locale+"/members");revalidatePath("/"+locale+"/members/"+memberId);revalidatePath("/"+locale+"/insights");
 redirect("/"+locale+"/members/"+memberId+"?saved=1");
}
export async function uploadMemberPhoto(formData:FormData) {
 const locale=localeSchema.parse(formData.get("locale")),memberId=z.string().uuid().parse(formData.get("member_id"));
 const {supabase,profile}=await requireUser(locale);
 if(!["ADMIN","MODERATOR"].includes(profile.role))redirect("/"+locale+"/members/"+memberId+"?error=photoPermission");
 const file=formData.get("profile_photo");
 const allowed:Record<string,string>={"image/jpeg":"jpg","image/png":"png","image/webp":"webp"};
 if(!(file instanceof File)||file.size===0||file.size>5*1024*1024||!allowed[file.type])redirect("/"+locale+"/members/"+memberId+"?error=photoFile");
 const {data:member,error:memberError}=await supabase.from("members").select("profile_photo_path").eq("id",memberId).is("archived_at",null).maybeSingle();
 if(memberError||!member)redirect("/"+locale+"/members/"+memberId+"?error=notfound");
 const path=memberId+"/"+crypto.randomUUID()+"."+allowed[file.type];
 const {error:uploadError}=await supabase.storage.from("member-photos").upload(path,file,{upsert:false,contentType:file.type,cacheControl:"3600"});
 if(uploadError){console.error("Member photo upload failed.",uploadError);redirect("/"+locale+"/members/"+memberId+"?error=photoUpload");}
 const {error:saveError}=await supabase.from("members").update({profile_photo_path:path,updated_at:new Date().toISOString()}).eq("id",memberId).is("archived_at",null);
 if(saveError){await supabase.storage.from("member-photos").remove([path]);console.error("Member photo path save failed.",saveError);redirect("/"+locale+"/members/"+memberId+"?error=photoSave");}
 if(member.profile_photo_path&&member.profile_photo_path!==path){
  const {error:removeError}=await supabase.storage.from("member-photos").remove([member.profile_photo_path]);
  if(removeError)console.error("Previous member photo could not be removed.",removeError);
 }
 revalidatePath("/"+locale+"/members");revalidatePath("/"+locale+"/members/"+memberId);
 redirect("/"+locale+"/members/"+memberId+"?photoSaved=1");
}
export async function removeMemberPhoto(formData:FormData) {
 const locale=localeSchema.parse(formData.get("locale")),memberId=z.string().uuid().parse(formData.get("member_id"));
 const {supabase,profile}=await requireUser(locale);
 if(!["ADMIN","MODERATOR"].includes(profile.role))redirect("/"+locale+"/members/"+memberId+"?error=photoPermission");
 const {data:member,error:readError}=await supabase.from("members").select("profile_photo_path").eq("id",memberId).is("archived_at",null).maybeSingle();
 if(readError||!member)redirect("/"+locale+"/members/"+memberId+"?error=notfound");
 if(member.profile_photo_path){
  const {error:removeError}=await supabase.storage.from("member-photos").remove([member.profile_photo_path]);
  if(removeError){console.error("Member photo removal failed.",removeError);redirect("/"+locale+"/members/"+memberId+"?error=photoUpload");}
 }
 const {error:updateError}=await supabase.from("members").update({profile_photo_path:null,updated_at:new Date().toISOString()}).eq("id",memberId).is("archived_at",null);
 if(updateError){console.error("Member photo reference could not be cleared.",updateError);redirect("/"+locale+"/members/"+memberId+"?error=photoSave");}
 revalidatePath("/"+locale+"/members");revalidatePath("/"+locale+"/members/"+memberId);
 redirect("/"+locale+"/members/"+memberId+"?photoRemoved=1");
}
export async function archiveMember(formData:FormData) {
 const locale=localeSchema.parse(formData.get("locale")),memberId=z.string().uuid().parse(formData.get("member_id"));
 const {supabase}=await requireUser(locale);
 const {error}=await supabase.from("members").update({archived_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq("id",memberId).is("archived_at",null);
 if(error){console.error("Member archive failed.",error);redirect("/"+locale+"/members/"+memberId+"?error=archive");}
 revalidatePath("/"+locale+"/members");revalidatePath("/"+locale+"/insights");redirect("/"+locale+"/members?archived=1");
}
export async function updateMemberDepartments(formData:FormData) {
 const locale=localeSchema.parse(formData.get("locale")),memberId=z.string().uuid().parse(formData.get("member_id"));
 const {supabase,profile}=await requireUser(locale);
 if(profile.role!=="ADMIN")redirect("/"+locale+"/members/"+memberId+"?error=departmentPermission");
 const departmentIds=[...new Set(formData.getAll("department_ids").filter((v):v is string=>typeof v==="string"&&z.string().uuid().safeParse(v).success))];
 const {data:memberTeams}=await supabase.from("member_teams").select("team_id").eq("member_id",memberId);
 const teamIds=(memberTeams||[]).map(row=>row.team_id);
 const {data:teamParents}=teamIds.length?await supabase.from("teams").select("department_id").in("id",teamIds):{data:[]};
 const finalDepartmentIds=[...new Set([...departmentIds,...(teamParents||[]).map(row=>row.department_id)])];
 const {error:deleteError}=await supabase.from("member_departments").delete().eq("member_id",memberId);
 if(deleteError){console.error("Could not clear member department assignments.",deleteError);redirect("/"+locale+"/members/"+memberId+"?error=departments");}
 if(finalDepartmentIds.length){
  const {error}=await supabase.from("member_departments").insert(finalDepartmentIds.map(department_id=>({member_id:memberId,department_id})));
  if(error){console.error("Could not save member department assignments.",error);redirect("/"+locale+"/members/"+memberId+"?error=departments");}
 }
 revalidatePath("/"+locale+"/members");revalidatePath("/"+locale+"/members/"+memberId);
 redirect("/"+locale+"/members/"+memberId+"?departmentsSaved=1");
}
export async function updateMemberStatus(formData:FormData) {
 const locale=localeSchema.parse(formData.get("locale")),memberId=z.string().uuid().parse(formData.get("member_id"));
 const nextStatus=z.enum(["ACTIVE","INACTIVE","SUSPENDED","FORMER_MEMBER","PENDING"]).parse(formData.get("status"));
 const reason=z.string().trim().max(1000).optional().parse(formData.get("reason")||undefined);
 const {supabase,user}=await requireUser(locale);
 const {data:current,error:readError}=await supabase.from("members").select("status").eq("id",memberId).is("archived_at",null).single();
 if(readError||!current)redirect("/"+locale+"/members/"+memberId+"?error=notfound");
 if(current.status!==nextStatus){
  const {error}=await supabase.from("members").update({status:nextStatus,updated_at:new Date().toISOString()}).eq("id",memberId);
  if(error){console.error("Member status update failed.",error);redirect("/"+locale+"/members/"+memberId+"?error=save");}
  const {error:historyError}=await supabase.from("member_status_history").insert({member_id:memberId,old_status:current.status,new_status:nextStatus,changed_by:user.id,reason:clean(reason)});
  if(historyError)console.error("Member status history could not be recorded.",historyError);
 }
 revalidatePath("/"+locale+"/members");revalidatePath("/"+locale+"/members/"+memberId);revalidatePath("/"+locale+"/insights");
 redirect("/"+locale+"/members/"+memberId+"?saved=1");
}

const importRowSchema=z.object({
 first_name:z.string().trim().min(1).max(100),middle_name:z.string().trim().max(100).optional(),last_name:z.string().trim().min(1).max(100),
 preferred_name:z.string().trim().max(100).optional(),email:z.string().trim().email().max(254).optional(),job_title:z.string().trim().max(120).optional(),national_id:z.string().trim().max(40).optional(),phone_number:z.string().trim().max(40).optional(),
 member_type:z.enum(["PERMANENT","TEMPORARY"]).default("PERMANENT"),status:z.enum(["ACTIVE","INACTIVE","SUSPENDED","FORMER_MEMBER"]).default("ACTIVE"),
 joined_on:z.string().date().optional(),date_of_birth:z.string().date().optional(),notes:z.string().trim().max(4000).optional()
});
export async function importMembers(formData:FormData) {
 const locale=localeSchema.parse(formData.get("locale")),raw=formData.get("rows");
 if(typeof raw!=="string"||raw.length>1_000_000)redirect("/"+locale+"/members?importError=file");
 let decoded:unknown;try{decoded=JSON.parse(raw)}catch{redirect("/"+locale+"/members?importError=file");}
 const parsed=z.array(importRowSchema).min(1).max(200).safeParse(decoded);
 if(!parsed.success)redirect("/"+locale+"/members?importError=validation");
 const {supabase,user}=await requireUser(locale);
 const incoming=parsed.data;
 const ids=[...new Set(incoming.map(r=>clean(r.national_id)).filter((v):v is string=>!!v))];
 const existing=new Set<string>();
 for(let i=0;i<ids.length;i+=100){
  const {data,error}=await supabase.from("members").select("national_id").in("national_id",ids.slice(i,i+100)).is("archived_at",null);
  if(error){console.error("Member import duplicate check failed.",error);redirect("/"+locale+"/members?importError=check");}
  for(const row of data||[])if(row.national_id)existing.add(row.national_id);
 }
 const seen=new Set<string>(),accepted:typeof incoming=[];
 let skipped=0;
 for(const row of incoming){
  const id=clean(row.national_id);
  if((id&& (existing.has(id)||seen.has(id)))){skipped++;continue;}
  if(id)seen.add(id);
  accepted.push(row);
 }
 if(!accepted.length)redirect("/"+locale+"/members?imported=0&skipped="+skipped);
 const payload=accepted.map(r=>({first_name:r.first_name,middle_name:clean(r.middle_name),last_name:r.last_name,preferred_name:clean(r.preferred_name),email:clean(r.email),job_title:clean(r.job_title),national_id:clean(r.national_id),member_type:r.member_type,status:r.status,joined_on:clean(r.joined_on),date_of_birth:clean(r.date_of_birth),notes:clean(r.notes)}));
 const {data:created,error}=await supabase.from("members").insert(payload).select("id,member_number,first_name,middle_name,last_name,national_id");
 if(error||!created){console.error("Member import failed.",error);redirect("/"+locale+"/members?importError=save");}
 const phoneRows: {member_id:string;phone_number:string;is_primary:boolean}[]=[];
 const byNational=new Map(created.filter(m=>m.national_id).map(m=>[m.national_id as string,m.id]));
 const byName=new Map<string,string[]>();
 for(const m of created){const k=[m.first_name,m.middle_name||"",m.last_name].join("|").toLocaleLowerCase();byName.set(k,[...(byName.get(k)||[]),m.id]);}
 for(const row of accepted){if(!clean(row.phone_number))continue;const id=clean(row.national_id);let memberId=id?byNational.get(id):undefined;if(!memberId){const k=[row.first_name,clean(row.middle_name)||"",row.last_name].join("|").toLocaleLowerCase();memberId=byName.get(k)?.shift();}if(memberId)phoneRows.push({member_id:memberId,phone_number:clean(row.phone_number)!,is_primary:true});}
 if(phoneRows.length){const {error:phoneError}=await supabase.from("member_phones").insert(phoneRows);if(phoneError)console.error("Some imported member phone numbers could not be saved.",phoneError);}
 const nonActive=accepted.filter(r=>r.status!=="ACTIVE");
 if(nonActive.length){const history:{member_id:string;old_status:null;new_status:"INACTIVE"|"SUSPENDED"|"FORMER_MEMBER";changed_by:string;reason:string}[]=[];for(const row of nonActive){const match=created.find(m=>m.national_id&&m.national_id===clean(row.national_id))||created.find(m=>m.first_name===row.first_name&&m.last_name===row.last_name);if(match)history.push({member_id:match.id,old_status:null,new_status:row.status as "INACTIVE"|"SUSPENDED"|"FORMER_MEMBER",changed_by:user.id,reason:"Initial status from Excel import"});}if(history.length)await supabase.from("member_status_history").insert(history);}
 revalidatePath("/"+locale+"/members");revalidatePath("/"+locale+"/insights");
 redirect("/"+locale+"/members?imported="+created.length+"&skipped="+skipped);
}
export async function saveOrganizationLogo(formData:FormData) {
 const locale=localeSchema.parse(formData.get("locale"));
 const {supabase,user,profile}=await requireUser(locale);
 if(profile.role!=="ADMIN")redirect("/"+locale+"/settings?error=permission");
 const file=formData.get("logo");
 if(!(file instanceof File)||file.size===0||file.size>5*1024*1024||!["image/png","image/jpeg","image/webp","image/svg+xml","image/x-icon","image/vnd.microsoft.icon"].includes(file.type))redirect("/"+locale+"/settings?error=file");
 const {error:uploadError}=await supabase.storage.from("brand-assets").upload("organization/logo",file,{upsert:true,contentType:file.type,cacheControl:"0"});
 if(uploadError){console.error("Organization logo upload failed.",uploadError);redirect("/"+locale+"/settings?error=upload");}
 const {data}=supabase.storage.from("brand-assets").getPublicUrl("organization/logo");
 const logoUrl=data.publicUrl+"?v="+Date.now();
 const {error}=await supabase.from("organization_settings").upsert({id:true,logo_url:logoUrl,updated_at:new Date().toISOString(),updated_by:user.id},{onConflict:"id"});
 if(error){console.error("Organization logo setting could not be saved.",error);redirect("/"+locale+"/settings?error=save");}
 revalidatePath("/"+locale+"/settings");revalidatePath("/"+locale+"/members");revalidatePath("/site-icon");
 redirect("/"+locale+"/settings?saved=1");
}

const activitySchema=z.object({title:z.string().trim().min(2).max(180),activity_type:z.enum(["WORKSHOP","REHEARSAL"]),description:z.string().trim().max(3000).optional(),starts_at:z.string().min(1),ends_at:z.string().optional(),location:z.string().trim().max(250).optional(),department_id:z.string().uuid().optional().or(z.literal("")),team_id:z.string().uuid().optional().or(z.literal(""))});
export async function createActivity(formData:FormData) {
 const locale=localeSchema.parse(formData.get("locale")),parsed=activitySchema.safeParse(Object.fromEntries(formData.entries()));
 if(!parsed.success)redirect("/"+locale+"/activities?error=validation");
 const {supabase,user}=await requireUser(locale),v=parsed.data;
 if(v.department_id){const {data:department}=await supabase.from("departments").select("id").eq("id",v.department_id).eq("is_active",true).is("archived_at",null).maybeSingle();if(!department)redirect("/"+locale+"/activities?error=department");}
 if(v.team_id){const {data:team}=await supabase.from("teams").select("id,department_id").eq("id",v.team_id).eq("is_active",true).is("archived_at",null).maybeSingle();if(!team||(v.department_id&&team.department_id!==v.department_id))redirect("/"+locale+"/activities?error=team");}
 const start=new Date(v.starts_at),end=v.ends_at?new Date(v.ends_at):null;
 if(Number.isNaN(start.getTime())||(end&& (Number.isNaN(end.getTime())||end<start)))redirect("/"+locale+"/activities?error=dates");
 const {error}=await supabase.from("activities").insert({title:v.title,activity_type:v.activity_type,description:clean(v.description),starts_at:start.toISOString(),ends_at:end?.toISOString()||null,location:clean(v.location),department_id:clean(v.department_id),team_id:clean(v.team_id),created_by:user.id});
 if(error){console.error("Activity creation failed.",error);redirect("/"+locale+"/activities?error=activity");}
 revalidatePath("/"+locale+"/attendance");revalidatePath("/"+locale+"/activities");revalidatePath("/"+locale+"/insights");redirect("/"+locale+"/activities?activityCreated=1");
}
export async function recordAttendance(formData:FormData) {
 const locale=localeSchema.parse(formData.get("locale")),activityId=z.string().uuid().parse(formData.get("activity_id")),memberId=z.string().uuid().parse(formData.get("member_id"));
 const status=z.enum(["PRESENT","ABSENT","LATE","EXCUSED","LEFT_EARLY"]).parse(formData.get("status"));
 const note=z.string().trim().max(1000).optional().parse(formData.get("note")||undefined);
 const {supabase,user}=await requireUser(locale);
 const {data:activity}=await supabase.from("activities").select("id,department_id,team_id").eq("id",activityId).is("archived_at",null).maybeSingle();
 if(!activity)redirect("/"+locale+"/attendance?error=activity");
 if(activity.team_id){const {data:assignment}=await supabase.from("member_teams").select("member_id").eq("member_id",memberId).eq("team_id",activity.team_id).maybeSingle();if(!assignment)redirect("/"+locale+"/attendance?error=scope");}
 else if(activity.department_id){const {data:assignment}=await supabase.from("member_departments").select("member_id").eq("member_id",memberId).eq("department_id",activity.department_id).maybeSingle();if(!assignment)redirect("/"+locale+"/attendance?error=scope");}
 const {data:old}=await supabase.from("attendance_records").select("id,status").eq("activity_id",activityId).eq("member_id",memberId).maybeSingle();
 const payload={activity_id:activityId,member_id:memberId,status,recorded_by:user.id,note:clean(note),recorded_at:new Date().toISOString()};
 const {error}=await supabase.from("attendance_records").upsert(payload,{onConflict:"activity_id,member_id"}).select("id").single();
 if(error){console.error("Attendance save failed.",error);redirect("/"+locale+"/attendance?error=attendance");}
 if(old&&old.status!==status) {
  const {data:record}=await supabase.from("attendance_records").select("id").eq("activity_id",activityId).eq("member_id",memberId).single();
  if(record)await supabase.from("attendance_history").insert({attendance_record_id:record.id,old_status:old.status,new_status:status,changed_by:user.id,reason:clean(note)});
 }
 revalidatePath("/"+locale+"/attendance");revalidatePath("/"+locale+"/insights");redirect("/"+locale+"/attendance?saved=1");
}
