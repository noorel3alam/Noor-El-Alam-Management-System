"use server";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
export async function signOut(locale:string) {
 const safeLocale=locale==="ar"?"ar":"en";
 const supabase=await createClient();
 await supabase.auth.signOut();
 redirect("/"+safeLocale+"/login");
}