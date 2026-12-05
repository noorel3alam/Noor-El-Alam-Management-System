"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {z} from "zod";
import {requireUser} from "@/lib/auth";
const localeSchema=z.enum(["en","ar"]);
const text=(value:FormDataEntryValue|null,max=100)=>String(value||"").trim().slice(0,max);
async function manager(locale:"en"|"ar"){const context=await requireUser(locale);if(context.profile.role!=="ADMIN"&&context.profile.role!=="MODERATOR")redirect("/"+locale+"/access-denied");return context;}
function refresh(locale:"en"|"ar"){for(const path of ["/departments","/members","/activities","/attendance","/tasks","/productions","/insights"])revalidatePath("/"+locale+path);}
export async function createDepartment(formData:FormData){const locale=localeSchema.parse(formData.get("locale")),name_en=text(formData.get("name_en")),name_ar=text(formData.get("name_ar")),description=text(formData.get("description"),1000);if(name_en.length<2||name_ar.length<2)redirect("/"+locale+"/departments?error=department");const {supabase}=await manager(locale);const {error}=await supabase.from("departments").insert({name_en,name_ar,description:description||null});if(error){console.error("Department creation failed",error);redirect("/"+locale+"/departments?error=department");}refresh(locale);redirect("/"+locale+"/departments?saved=department");}
export async function setDepartmentActive(formData:FormData){const locale=localeSchema.parse(formData.get("locale")),id=z.string().uuid().parse(formData.get("department_id")),active=formData.get("active")==="true";const {supabase}=await manager(locale);const {error}=await supabase.from("departments").update({is_active:active,updated_at:new Date().toISOString()}).eq("id",id);if(error){console.error("Department status update failed",error);redirect("/"+locale+"/departments?error=save");}refresh(locale);redirect("/"+locale+"/departments?saved=updated");}
