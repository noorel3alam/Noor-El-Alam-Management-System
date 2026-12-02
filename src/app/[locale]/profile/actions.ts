"use server";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
export async function updatePreferences(formData:FormData) {
 const locale=formData.get("locale");
 const preferredLocale=formData.get("preferred_locale");
 const preferredTheme=formData.get("preferred_theme");
 if((locale!=="en"&&locale!=="ar")||(preferredLocale!=="en"&&preferredLocale!=="ar")||(preferredTheme!=="light"&&preferredTheme!=="dark"&&preferredTheme!=="system")) redirect("/en/profile?error=validation");
 const supabase=await createClient();
 const {data:{user},error:authError}=await supabase.auth.getUser();
 if(authError||!user) redirect("/"+locale+"/login");
 const {error}=await supabase.from("system_users").update({preferred_locale:preferredLocale,preferred_theme:preferredTheme}).eq("id",user.id);
 if(error) { console.error("Unable to save user preferences.",error); redirect("/"+locale+"/profile?error=save"); }
 redirect("/"+preferredLocale+"/profile?saved=1");
}