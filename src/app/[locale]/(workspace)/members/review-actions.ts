"use server";

import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {z} from "zod";
import {requireUser} from "@/lib/auth";

export async function reviewMemberApplication(formData:FormData) {
  const locale=z.enum(["en","ar"]).parse(formData.get("locale"));
  const applicationId=z.string().uuid().parse(formData.get("application_id"));
  const decision=z.enum(["approve","reject"]).parse(formData.get("decision"));
  const {supabase,user,profile}=await requireUser(locale);
  if(profile.role!=="ADMIN"&&profile.role!=="MODERATOR")redirect("/"+locale+"/access-denied");

  const {data:application,error:readError}=await supabase.from("member_applications")
    .select("id,full_name,preferred_name,phone_number,email,job_title,date_of_birth,national_id,is_student,university,college,academic_department,residence_governorate,residence_city,residence_address,department_id,profile_photo_path,status")
    .eq("id",applicationId).maybeSingle();
  if(readError||!application||application.status!=="PENDING")redirect("/"+locale+"/members/review?error=stale");

  if(decision==="reject"){
    const {data:claimed,error}=await supabase.from("member_applications").update({
      status:"REJECTED",reviewed_at:new Date().toISOString(),reviewed_by:user.id,profile_photo_path:null
    }).eq("id",applicationId).eq("status","PENDING").select("id").maybeSingle();
    if(error||!claimed){console.error("Application rejection failed",error);redirect("/"+locale+"/members/review?error=stale");}
    if(application.profile_photo_path){
      const {error:photoError}=await supabase.storage.from("member-photos").remove([application.profile_photo_path]);
      if(photoError)console.error("Rejected application photo cleanup failed",photoError);
    }
  }else{
    const {data:claimed,error:claimError}=await supabase.from("member_applications").update({
      status:"APPROVED",reviewed_at:new Date().toISOString(),reviewed_by:user.id
    }).eq("id",applicationId).eq("status","PENDING").select("id").maybeSingle();
    if(claimError||!claimed)redirect("/"+locale+"/members/review?error=stale");
    const releaseClaim=async()=>{await supabase.from("member_applications").update({
      status:"PENDING",reviewed_at:null,reviewed_by:null
    }).eq("id",applicationId).eq("status","APPROVED");};

    const nameParts=application.full_name.trim().split(/\s+/).filter(Boolean);
    const firstName=nameParts[0]||application.full_name.trim();
    const lastName=nameParts.slice(1).join(" ")||firstName;
    const {data:member,error:createError}=await supabase.from("members").insert({
      first_name:firstName,middle_name:null,last_name:lastName,
      preferred_name:application.preferred_name,
      email:application.email,job_title:application.job_title,date_of_birth:application.date_of_birth,national_id:application.national_id,
      is_student:application.is_student,university:application.university,college:application.college,academic_department:application.academic_department,
      residence_governorate:application.residence_governorate,residence_city:application.residence_city,residence_address:application.residence_address,
      profile_photo_path:application.profile_photo_path,
      member_type:"TEMPORARY",status:"ACTIVE",joined_on:new Date().toISOString().slice(0,10)
    }).select("id").single();
    if(createError||!member){await releaseClaim();console.error("Approved member creation failed",createError);redirect("/"+locale+"/members/review?error=create");}

    const rollback=async()=>{await supabase.from("members").update({archived_at:new Date().toISOString()}).eq("id",member.id);await releaseClaim();};
    const {error:phoneError}=await supabase.from("member_phones").insert({
      member_id:member.id,phone_number:application.phone_number,is_primary:true,label:"WhatsApp"
    });
    if(phoneError){await rollback();console.error("Approved member phone could not be saved",phoneError);redirect("/"+locale+"/members/review?error=save");}

    const {data:applicationDepartments,error:applicationDepartmentsError}=await supabase.from("member_application_departments").select("department_id").eq("application_id",applicationId);
    if(applicationDepartmentsError){await rollback();console.error("Application departments could not be read",applicationDepartmentsError);redirect("/"+locale+"/members/review?error=save");}
    const departmentIds=[...new Set((applicationDepartments||[]).map(row=>row.department_id))];
    if(!departmentIds.length&&application.department_id)departmentIds.push(application.department_id);
    if(departmentIds.length){
      const {error:departmentError}=await supabase.from("member_departments").insert(departmentIds.map(department_id=>({member_id:member.id,department_id})));
      if(departmentError){await rollback();console.error("Approved member departments could not be saved",departmentError);redirect("/"+locale+"/members/review?error=save");}
    }

    const {error:applicationError}=await supabase.from("member_applications").update({
      member_id:member.id
    }).eq("id",applicationId).eq("status","APPROVED");
    if(applicationError){await rollback();console.error("Application member link could not be saved",applicationError);redirect("/"+locale+"/members/review?error=save");}
  }

  revalidatePath("/"+locale+"/members");
  revalidatePath("/"+locale+"/members/review");
  revalidatePath("/"+locale+"/insights");
  redirect("/"+locale+"/members/review?reviewed="+decision);
}
