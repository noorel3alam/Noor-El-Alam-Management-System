"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {z} from "zod";
import {requireUser} from "@/lib/auth";

const localeSchema=z.enum(["en","ar"]);
const text=(value:FormDataEntryValue|null,max=100)=>String(value||"").trim().slice(0,max);
async function manager(locale:"en"|"ar"){
 const context=await requireUser(locale);
 if(context.profile.role!=="ADMIN"&&context.profile.role!=="MODERATOR")redirect("/"+locale+"/access-denied");
 return context;
}
function refresh(locale:"en"|"ar"){revalidatePath("/"+locale+"/teams");revalidatePath("/"+locale+"/members");revalidatePath("/"+locale+"/activities");revalidatePath("/"+locale+"/attendance");revalidatePath("/"+locale+"/tasks");revalidatePath("/"+locale+"/productions");revalidatePath("/"+locale+"/insights");}
export async function createDepartment(formData:FormData){
 const locale=localeSchema.parse(formData.get("locale")),name_en=text(formData.get("name_en")),name_ar=text(formData.get("name_ar")),description=text(formData.get("description"),1000);
 if(name_en.length<2||name_ar.length<2)redirect("/"+locale+"/teams?error=department");
 const {supabase}=await manager(locale);
 const {error}=await supabase.from("departments").insert({name_en,name_ar,description:description||null});
 if(error){console.error("Department creation failed",error);redirect("/"+locale+"/teams?error=department");}
 refresh(locale);redirect("/"+locale+"/teams?saved=department");
}
export async function createTeam(formData:FormData){
 const locale=localeSchema.parse(formData.get("locale")),department_id=z.string().uuid().parse(formData.get("department_id")),name_en=text(formData.get("name_en")),name_ar=text(formData.get("name_ar")),description=text(formData.get("description"),1000);
 if(name_en.length<2||name_ar.length<2)redirect("/"+locale+"/teams?error=team");
 const {supabase}=await manager(locale);
 const {data:department}=await supabase.from("departments").select("id").eq("id",department_id).eq("is_active",true).is("archived_at",null).maybeSingle();
 if(!department)redirect("/"+locale+"/teams?error=department");
 const {error}=await supabase.from("teams").insert({department_id,name_en,name_ar,description:description||null});
 if(error){console.error("Team creation failed",error);redirect("/"+locale+"/teams?error=team");}
 refresh(locale);redirect("/"+locale+"/teams?saved=team");
}
export async function setDepartmentActive(formData:FormData){
 const locale=localeSchema.parse(formData.get("locale")),id=z.string().uuid().parse(formData.get("department_id")),active=formData.get("active")==="true";
 const {supabase}=await manager(locale);
 const {error}=await supabase.from("departments").update({is_active:active,updated_at:new Date().toISOString()}).eq("id",id);
 if(error){console.error("Department status update failed",error);redirect("/"+locale+"/teams?error=save");}
 refresh(locale);redirect("/"+locale+"/teams?saved=updated");
}
export async function setTeamActive(formData:FormData){
 const locale=localeSchema.parse(formData.get("locale")),id=z.string().uuid().parse(formData.get("team_id")),active=formData.get("active")==="true";
 const {supabase}=await manager(locale);
 const {error}=await supabase.from("teams").update({is_active:active,updated_at:new Date().toISOString()}).eq("id",id);
 if(error){console.error("Team status update failed",error);redirect("/"+locale+"/teams?error=save");}
 refresh(locale);redirect("/"+locale+"/teams?saved=updated");
}
export async function updateMemberTeams(formData:FormData){
 const locale=localeSchema.parse(formData.get("locale")),member_id=z.string().uuid().parse(formData.get("member_id")),team_ids=formData.getAll("team_ids").map(String);
 const {supabase}=await manager(locale);
 const {data:member}=await supabase.from("members").select("id").eq("id",member_id).is("archived_at",null).maybeSingle();
 if(!member)redirect("/"+locale+"/members");
 let validIds:string[]=[];
 if(team_ids.length){const {data,error}=await supabase.from("teams").select("id").in("id",team_ids).eq("is_active",true).is("archived_at",null);if(error)redirect("/"+locale+"/members/"+member_id+"?error=teams");validIds=(data||[]).map(t=>t.id);if(validIds.length!==new Set(team_ids).size)redirect("/"+locale+"/members/"+member_id+"?error=teams");}
 const {error:deleteError}=await supabase.from("member_teams").delete().eq("member_id",member_id);
 if(deleteError)redirect("/"+locale+"/members/"+member_id+"?error=teams");
 if(validIds.length){const {error}=await supabase.from("member_teams").insert(validIds.map(team_id=>({member_id,team_id})));if(error){console.error("Member team assignments failed",error);redirect("/"+locale+"/members/"+member_id+"?error=teams");}}
 refresh(locale);redirect("/"+locale+"/members/"+member_id+"?teamsSaved=1");
}
