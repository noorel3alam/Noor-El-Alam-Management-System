"use client";

import {useEffect,useMemo,useState,type FormEvent} from "react";

type Department={id:string;name_en:string;name_ar:string};
type Team={id:string;department_id:string;name_en:string;name_ar:string};
type Props={locale:"en"|"ar"};
const endpoint=(process.env.NEXT_PUBLIC_SUPABASE_URL||"").replace(/\/$/,"")+"/functions/v1/public-member-applications";
const anonKey=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY||"";

export function PublicMemberApplicationForm({locale}:Props){
 const ar=locale==="ar";
 const [departments,setDepartments]=useState<Department[]>([]);
 const [teams,setTeams]=useState<Team[]>([]);
 const [departmentId,setDepartmentId]=useState("");
 const [loadingOptions,setLoadingOptions]=useState(true);
 const [submitting,setSubmitting]=useState(false);
 const [submitted,setSubmitted]=useState(false);
 const [error,setError]=useState("");
 const availableTeams=useMemo(()=>teams.filter(team=>team.department_id===departmentId),[teams,departmentId]);

 useEffect(()=>{
  let active=true;
  fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json",apikey:anonKey,Authorization:"Bearer "+anonKey},body:JSON.stringify({action:"options"})})
   .then(async response=>{const data=await response.json();if(!response.ok||!data.ok)throw new Error("options");if(active){setDepartments(data.departments||[]);setTeams(data.teams||[]);}})
   .catch(()=>{if(active)setError(ar?"تعذر تحميل الأقسام والفرق. حاول تحديث الصفحة.":"Could not load departments and teams. Please refresh the page.");})
   .finally(()=>{if(active)setLoadingOptions(false);});
  return()=>{active=false;};
 },[ar]);

 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();setError("");setSubmitting(true);
  const formElement=event.currentTarget;
  const form=new FormData(formElement);
  form.set("action","submit");
  try{
   const response=await fetch(endpoint,{method:"POST",headers:{apikey:anonKey,Authorization:"Bearer "+anonKey},body:form});
   const data=await response.json();
   if(!response.ok||!data.ok){
    const messages:Record<string,string>={
     validation:ar?"راجع الاسم ورقم الهاتف والوظيفة والبريد الإلكتروني.":"Check the name, phone, job title and email.",
     duplicate:ar?"يوجد طلب تسجيل معلق بنفس البيانات.":"A pending application already exists with these details.",
     already_member:ar?"رقم الهاتف مسجل بالفعل كعضو.":"This phone number already belongs to a member.",
     department_invalid:ar?"القسم المختار غير متاح.":"The selected department is unavailable.",
     team_invalid:ar?"الفريق لا يتبع القسم المختار.":"The selected team does not belong to that department.",
     photo_invalid:ar?"الصورة يجب أن تكون JPG أو PNG أو WEBP وبحد أقصى 5 ميجابايت.":"Photo must be JPG, PNG or WEBP and no larger than 5 MB.",
    };
    throw new Error(messages[data.code]|| (ar?"تعذر إرسال الطلب. حاول مرة أخرى.":"Could not submit the form. Please try again."));
   }
   setSubmitted(true);
   formElement.reset();
   setDepartmentId("");
  }catch(e){setError(e instanceof Error?e.message:(ar?"حدث خطأ غير متوقع.":"An unexpected error occurred."));}
  finally{setSubmitting(false);}
 }

 const inputClass="input";
 if(submitted)return <section className="data-panel" style={{maxWidth:760,margin:"32px auto",textAlign:"center",padding:36}}>
  <div style={{fontSize:42,marginBottom:12}}>✓</div>
  <h1>{ar?"تم استلام بياناتك بنجاح":"Your information has been received"}</h1>
  <p className="page-subtitle">{ar?"شكراً لاهتمامك بالانضمام إلى نور العالم. سيتم مراجعة بياناتك والتواصل معك عند الحاجة.":"Thank you for your interest in joining Noor El Alam. Your information will be reviewed and we will contact you if needed."}</p>
 </section>;

 return <section className="data-panel" style={{maxWidth:860,margin:"28px auto",padding:28}}>
  <div style={{marginBottom:24}}>
   <p className="eyebrow">{ar?"استمارة بيانات":"TEAM INFORMATION FORM"}</p>
   <h1 style={{fontSize:32,margin:"8px 0"}}>{ar?"انضم إلى فريق نور العالم":"Join Our Team"}</h1>
   <p className="page-subtitle">{ar?"املأ البيانات التالية. هذه الاستمارة لتجميع البيانات فقط ولا تنشئ حساباً على الموقع.":"Complete the form below. This collects information only and does not create a website account."}</p>
  </div>
  {error&&<p className="form-alert" role="alert">{error}</p>}
  <form className="record-form" onSubmit={submit}>
   <div className="form-grid">
    <label className="form-field form-field-wide"><span>{ar?"الاسم بالكامل *":"Full name *"}</span><input className={inputClass} name="full_name" required minLength={2} maxLength={250} autoComplete="name" placeholder={ar?"اكتب الاسم بالكامل":"Enter your full name"}/></label>
    <label className="form-field"><span>{ar?"الاسم المفضل":"Preferred name"}</span><input className={inputClass} name="preferred_name" maxLength={100}/></label>
    <label className="form-field"><span>{ar?"رقم الهاتف / واتساب *":"Phone / WhatsApp *"}</span><input className={inputClass} name="phone_number" type="tel" required minLength={8} maxLength={24} autoComplete="tel" placeholder="+20"/></label>
    <label className="form-field"><span>{ar?"البريد الإلكتروني":"Email address"}</span><input className={inputClass} name="email" type="email" maxLength={254} autoComplete="email"/></label>
    <label className="form-field"><span>{ar?"الوظيفة *":"Job title *"}</span><input className={inputClass} name="job_title" required minLength={2} maxLength={120} placeholder={ar?"مثال: مصور، مونتير، مدير إنتاج":"e.g. Photographer, Editor, Production Manager"}/></label>
    <label className="form-field"><span>{ar?"القسم":"Department"}</span><select className={inputClass} name="department_id" value={departmentId} onChange={event=>setDepartmentId(event.target.value)} disabled={loadingOptions}><option value="">{loadingOptions?(ar?"جارٍ التحميل...":"Loading..."):(ar?"اختر القسم":"Select a department")}</option>{departments.map(department=><option key={department.id} value={department.id}>{ar?department.name_ar:department.name_en}</option>)}</select></label>
    <label className="form-field"><span>{ar?"الفريق":"Team"}</span><select className={inputClass} name="team_id" disabled={!departmentId||loadingOptions}><option value="">{ar?"اختر الفريق":"Select a team"}</option>{availableTeams.map(team=><option key={team.id} value={team.id}>{ar?team.name_ar:team.name_en}</option>)}</select></label>
    <label className="form-field form-field-wide"><span>{ar?"الصورة الشخصية (اختياري)":"Profile photo (optional)"}</span><input className={inputClass} type="file" name="profile_photo" accept="image/jpeg,image/png,image/webp"/><small className="muted">{ar?"JPG أو PNG أو WEBP — حتى 5 ميجابايت. لا نطلب CV.":"JPG, PNG or WEBP — up to 5 MB. No CV required."}</small></label>
   </div>
   <div aria-hidden="true" style={{position:"absolute",left:"-10000px",width:1,height:1,overflow:"hidden"}}><label>Website<input name="website" tabIndex={-1} autoComplete="off"/></label></div>
   <button className="button" type="submit" disabled={submitting||loadingOptions}>{submitting?(ar?"جارٍ إرسال البيانات...":"Submitting..."):(ar?"إرسال البيانات":"Submit information")}</button>
  </form>
 </section>;
}
