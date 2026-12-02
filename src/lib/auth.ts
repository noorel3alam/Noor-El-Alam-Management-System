import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
export type AppRole = "ADMIN" | "MODERATOR";
export async function requireUser(locale:string) {
  const supabase=await createClient();
  const {data:{user},error}=await supabase.auth.getUser();
  if(error || !user) redirect("/"+locale+"/login");
  const {data:profile,error:profileError}=await supabase.from("profiles").select("id,full_name,role").eq("id",user.id).maybeSingle();
  if(profileError || !profile) redirect("/"+locale+"/login?error=profile");
  return {supabase,user,profile:profile as {id:string;full_name:string|null;role:AppRole}};
}
