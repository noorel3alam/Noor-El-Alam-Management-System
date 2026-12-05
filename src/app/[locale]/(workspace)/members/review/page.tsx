import Link from "next/link";
import {notFound} from "next/navigation";
import {isLocale} from "@/lib/i18n";
import {requireUser} from "@/lib/auth";
import {reviewMemberApplication} from "../review-actions";
import {LiveWorkspaceStats} from "@/components/live-workspace-stats";

type Application={id:string;full_name:string;preferred_name:string|null;phone_number:string;email:string|null;job_title:string;national_id:string|null;is_student:boolean;university:string|null;college:string|null;academic_department:string|null;residence_governorate:string|null;residence_city:string|null;residence_address:string|null;department_id:string|null;team_id:string|null;profile_photo_path:string|null;submitted_at:string;departments?:{name_en:string;name_ar:string}|null;teams?:{name_en:string;name_ar:string}|null};

export default async function MemberReviewPage({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<{reviewed?:string;error?:string}>}) {
  const {locale}=await params;if(!isLocale(locale))notFound();
  const ar=locale==="ar";const query=await searchParams;
  const {supabase}=await requireUser(locale);
  const [{data,error},{data:departments},{data:teams},{count:totalApplications}]=await Promise.all([
    supabase.from("member_applications").select("id,full_name,preferred_name,phone_number,email,job_title,national_id,is_student,university,college,academic_department,residence_governorate,residence_city,residence_address,department_id,team_id,profile_photo_path,submitted_at").eq("status","PENDING").order("submitted_at",{ascending:true}),
    supabase.from("departments").select("id,name_en,name_ar"),
    supabase.from("teams").select("id,name_en,name_ar"),
    supabase.from("member_applications").select("id",{count:"exact",head:true}).neq("status","REJECTED")
  ]);
  const applications=(data||[]) as Application[];
  const departmentById=new Map((departments||[]).map((d:any)=>[d.id,d]));
  const teamById=new Map((teams||[]).map((t:any)=>[t.id,t]));
  const photoPaths=[...new Set(applications.map(a=>a.profile_photo_path).filter((p):p is string=>Boolean(p)))];
  const {data:photos}=photoPaths.length?await supabase.storage.from("member-photos").createSignedUrls(photoPaths,3600):{data:[]};
  const photoByPath=new Map((photos||[]).map(p=>[p.path,p.signedUrl]));
  return <>
    <div className="breadcrumb"><Link href={"/"+locale+"/members"}>{ar?"الأعضاء":"Members"}</Link> / {ar?"طلبات التسجيل":"Submissions"}</div>
    <section className="page-heading"><div><p className="eyebrow">{ar?"مراجعة الاستمارات":"FORM REVIEW"}</p><h1>{ar?"طلبات تجميع البيانات":"Member form submissions"}</h1><p className="page-subtitle">{ar?"البيانات المرسلة من استمارة Join Our Team. عند الموافقة يتحول الطلب إلى سجل عضو حقيقي دون إنشاء حساب دخول.":"Information submitted through Join Our Team. Approval creates a real member record without creating a login account."}</p></div><span className="role-pill">{applications.length} {ar?"طلب معلق":"pending"}</span></section>
    <LiveWorkspaceStats locale={locale} variant="applications" initialCounts={{members:0,activeMembers:0,applications:totalApplications||0,pendingApplications:applications.length}}/>
    {query.reviewed&&<p className="success-banner" role="status">{query.reviewed==="approve"?(ar?"تمت الموافقة وإضافة البيانات إلى صفحة الأعضاء.":"Application approved and added to Members."):(ar?"تم رفض الطلب.":"Application rejected.")}</p>}
    {query.error&&<p className="form-alert" role="alert">{query.error==="create"?(ar?"تعذر إنشاء سجل العضو.":"Could not create the member record."):(ar?"تعذر تحديث الطلب أو تم التعامل معه مسبقاً.":"Could not update this application, or it has already been reviewed.")}</p>}
    {error?<p className="form-alert">{ar?"تعذر تحميل الطلبات.":"Could not load submissions."}</p>:!applications.length?<section className="data-panel"><p className="muted">{ar?"لا توجد طلبات معلقة حالياً.":"There are no pending submissions."}</p><p><Link className="text-link" href={"/"+locale+"/join-us"}>{ar?"فتح استمارة التسجيل":"Open public form"} ↗</Link></p></section>:<section className="data-panel">
      <div className="section-heading"><div><h2>{ar?"الطلبات الجديدة":"New submissions"}</h2><p className="page-subtitle"><Link className="text-link" href={"/"+locale+"/join-us"}>{ar?"رابط الاستمارة العامة":"Public form link"}: /{locale}/join-us</Link></p></div></div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>{ar?"الصورة والاسم":"Applicant"}</th><th>{ar?"الوظيفة":"Job title"}</th><th>{ar?"الهاتف":"Phone"}</th><th>{ar?"البريد":"Email"}</th><th>{ar?"الدراسة":"Education"}</th><th>{ar?"السكن":"Residence"}</th><th>{ar?"الرقم القومي":"National ID"}</th><th>{ar?"القسم / الفريق":"Department / team"}</th><th>{ar?"تاريخ الإرسال":"Submitted"}</th><th>{ar?"الإجراء":"Decision"}</th></tr></thead><tbody>{applications.map(app=>{const department=app.department_id?departmentById.get(app.department_id) as any:null;const team=app.team_id?teamById.get(app.team_id) as any:null;const photo=app.profile_photo_path?photoByPath.get(app.profile_photo_path):null;return <tr key={app.id}>
        <td><div style={{display:"flex",alignItems:"center",gap:10}}>{photo?<img src={photo} alt="" style={{width:42,height:42,borderRadius:"50%",objectFit:"cover"}}/>:<span className="avatar">{app.full_name.slice(0,1)}</span>}<strong>{app.full_name}</strong></div></td>
        <td>{app.job_title}</td><td dir="ltr" className="member-data-ltr">{app.phone_number}</td><td>{app.email||"—"}</td>
        <td>{app.is_student?(ar?"طالب":"Student"):"—"}{app.is_student?<small className="muted" style={{display:"block"}}>{[app.university,app.college,app.academic_department].filter(Boolean).join(" · ")||"—"}</small>:null}</td>
        <td>{[app.residence_governorate,app.residence_city,app.residence_address].filter(Boolean).join(" · ")||"—"}</td>
        <td dir="ltr" className="member-data-ltr">{app.national_id||"—"}</td>
        <td>{department?(ar?department.name_ar:department.name_en):"—"}{team?<small className="muted" style={{display:"block"}}>{ar?team.name_ar:team.name_en}</small>:null}</td>
        <td>{new Date(app.submitted_at).toLocaleDateString(ar?"ar-EG":"en-GB",{timeZone:"Africa/Cairo"})}</td>
        <td><div className="member-tool-actions"><form action={reviewMemberApplication}><input type="hidden" name="locale" value={locale}/><input type="hidden" name="application_id" value={app.id}/><input type="hidden" name="decision" value="approve"/><button className="button" type="submit">{ar?"قبول وإضافة":"Approve & add"}</button></form><form action={reviewMemberApplication}><input type="hidden" name="locale" value={locale}/><input type="hidden" name="application_id" value={app.id}/><input type="hidden" name="decision" value="reject"/><button className="button button-danger" type="submit">{ar?"رفض":"Reject"}</button></form></div></td>
      </tr>})}</tbody></table></div>
    </section>}
  </>;
}
