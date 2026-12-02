import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
export type AppRole = "ADMIN" | "MODERATOR";
export type AppTheme = "light" | "dark" | "system";
type SystemUser = { id:string; display_name:string|null; is_active:boolean; preferred_locale:"en"|"ar"; preferred_theme:AppTheme; user_roles:{role:{code:AppRole}|null}[] };
export async function requireUser(locale:string) {
  let supabase: Awaited<ReturnType<typeof createClient>>;
  try { supabase=await createClient(); }
  catch(error) { console.error("Supabase server configuration is unavailable.",error); redirect("/"+locale+"/login?error=configuration"); }
  const {data:{user},error}=await supabase.auth.getUser();
  if(error||!user) redirect("/"+locale+"/login");
  const {data,error:userError}=await supabase.from("system_users").select("id,display_name,is_active,preferred_locale,preferred_theme,user_roles!user_roles_user_id_fkey(role:roles(code))").eq("id",user.id).maybeSingle();
  if(userError||!data) { console.error("Unable to load the authenticated system user.",userError); redirect("/"+locale+"/login?error=profile"); }
  const systemUser=data as unknown as SystemUser;
  if(!systemUser.is_active) { await supabase.auth.signOut(); redirect("/"+locale+"/login?error=inactive"); }
  const role=systemUser.user_roles?.map((assignment)=>assignment.role?.code).find((value):value is AppRole=>value==="ADMIN"||value==="MODERATOR");
  if(!role) redirect("/"+locale+"/access-denied");
  return {supabase,user,profile:{id:systemUser.id,full_name:systemUser.display_name,role,preferred_locale:systemUser.preferred_locale,preferred_theme:systemUser.preferred_theme}};
}
