"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {z} from "zod";
import {requireUser} from "@/lib/auth";
const localeSchema=z.enum(["en","ar"]);
async function invoke(locale:"en"|"ar",body:Record<string,string>){
 const {supabase}=await requireUser(locale);
 const {data,error}=await supabase.functions.invoke("manage-system-users",{body});
 if(error||!data?.ok){const code=String(data?.code||"operation");console.error("System account management failed.",error||data);redirect("/"+locale+"/users?error="+(code==="duplicate"?"duplicate":code==="username_taken"?"username_taken":code==="last_admin"?"last_admin":code==="forbidden"?"permission":"operation"));}
 revalidatePath("/"+locale+"/users");
}
export async function createSystemAccount(formData:FormData){
 const locale=localeSchema.parse(formData.get("locale"));
 const display_name=z.string().trim().min(2).max(100).parse(formData.get("display_name"));
 const username=z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9._-]{2,29}$/).parse(formData.get("username"));
 const email=z.string().trim().email().max(254).transform(v=>v.toLowerCase()).parse(formData.get("email"));
 const password=z.string().min(12).max(72).parse(formData.get("password"));
 const confirm_password=z.string().min(12).max(72).parse(formData.get("confirm_password"));
 if(password!==confirm_password)redirect("/"+locale+"/users?error=password_mismatch");
 const role=z.enum(["ADMIN","MODERATOR"]).parse(formData.get("role"));
 const {profile}=await requireUser(locale);
 if(profile.role!=="ADMIN")redirect("/"+locale+"/users?error=permission");
 await invoke(locale,{action:"create",display_name,username,email,password,role});
 redirect("/"+locale+"/users?created=1");
}
export async function updateSystemAccount(formData:FormData){
 const locale=localeSchema.parse(formData.get("locale")),user_id=z.string().uuid().parse(formData.get("user_id"));
 const action=z.enum(["role","active"]).parse(formData.get("action"));
 const {profile}=await requireUser(locale);
 if(profile.role!=="ADMIN")redirect("/"+locale+"/users?error=permission");
 const body:Record<string,string>={action,user_id};
 if(action==="role")body.role=z.enum(["ADMIN","MODERATOR"]).parse(formData.get("role"));
 else body.is_active=z.enum(["true","false"]).parse(formData.get("is_active"));
 await invoke(locale,body);
 redirect("/"+locale+"/users?updated=1");
}
export async function deleteSystemAccount(formData:FormData){
 const locale=localeSchema.parse(formData.get("locale")),user_id=z.string().uuid().parse(formData.get("user_id"));
 if(formData.get("confirm_delete")!=="yes")redirect("/"+locale+"/users?error=confirmation");
 const {profile}=await requireUser(locale);
 if(profile.role!=="ADMIN")redirect("/"+locale+"/users?error=permission");
 await invoke(locale,{action:"delete",user_id});
 redirect("/"+locale+"/users?deleted=1");
}
