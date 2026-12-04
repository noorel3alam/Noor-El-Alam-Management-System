"use server";

import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {z} from "zod";
import {requireUser} from "@/lib/auth";

export async function reviewMemberApplication(formData:FormData) {
  const locale=z.enum(["en","ar"]).parse(formData.get("locale"));
  const memberId=z.string().uuid().parse(formData.get("member_id"));
  const decision=z.enum(["approve","reject"]).parse(formData.get("decision"));
  const {supabase,user,profile}=await requireUser(locale);
  if(profile.role!=="ADMIN"&&profile.role!=="MODERATOR")redirect("/"+locale+"/access-denied");
  const {data:member,error:readError}=await supabase.from("members").select("status,joined_on").eq("id",memberId).is("archived_at",null).maybeSingle();
  if(readError||!member||member.status!=="PENDING")redirect("/"+locale+"/members/review?error=stale");
  const nextStatus=decision==="approve"?"ACTIVE":"INACTIVE";
  const {error}=await supabase.from("members").update({
    status:nextStatus,
    joined_on:decision==="approve"?(member.joined_on||new Date().toISOString().slice(0,10)):member.joined_on,
    updated_at:new Date().toISOString()
  }).eq("id",memberId).eq("status","PENDING");
  if(error){console.error("Member application review failed.",error);redirect("/"+locale+"/members/review?error=save");}
  const {error:historyError}=await supabase.from("member_status_history").insert({
    member_id:memberId,old_status:"PENDING",new_status:nextStatus,changed_by:user.id,
    reason:decision==="approve"?"Membership application approved":"Membership application rejected"
  });
  if(historyError)console.error("Member application history could not be recorded.",historyError);
  revalidatePath("/"+locale+"/members");
  revalidatePath("/"+locale+"/members/review");
  revalidatePath("/"+locale+"/member");
  redirect("/"+locale+"/members/review?reviewed="+decision);
}
