import Link from "next/link";
import {notFound} from "next/navigation";
import {isLocale} from "@/lib/i18n";
import {requireUser} from "@/lib/auth";
import {reviewMemberApplication} from "../review-actions";
import {LiveWorkspaceStats} from "@/components/live-workspace-stats";
type Application={id:string;full_name:string;phone_number:string;email:string|null;job_title:string|null;date_of_birth:string|null;national_id:string|null;is_student:boolean;university:string|null;college:string|null;academic_department:string|null;residence_address:string|null;department_id:string|null;profile_photo_path:string|null;submitted_at:string;member_application_departments?:{department_id:string;departments:{name_en:string;name_ar:string}|{name_en:string;name_ar:string}[]|null}[]};
function ageFromDate(value:string|null){if(!value)return null;const birth=new Date(value+"T00:00:00");if(Number.isNaN(birth.getTime()))return null;const today=new Date();let age=today.getFullYear()-birth.getFullYear();if(today.getMonth()<birth.getMonth()||(today.getMonth()===birth.getMonth()&&today.getDate()<birth.getDate()))age--;return age>=0&&age<=120?age:null;}
export default async function MemberReviewPage({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<{reviewed?:string;error?:string}>}) {
 const {locale}=await params;if(!isLocale(locale))notFound();const ar=locale==="ar";const query=await searchParams;const {supabase}=await requireUser(locale);
 const [{data,error},{count:totalApplications}]=await Promise.all([
  supabase.from("member_applications").select("id,full_name,phone_number,email,job_title,date_of_birth,national_id,is_student,university,college,academic_department,residence_address,department_id,profile_photo_path,submitted_at,member_application_departments(department_id,departments(name_en,name_ar))").eq("status","PENDING").order("submitted_at",{ascending:true}),
  supabase.from("member_applications").select("id",{count:"exact",head:true}).neq("status","REJECTED")
 ]);
 const applications=(data||[]) as Application[];const photoPaths=[...new Set(applications.map(a=>a.profile_photo_path).filter((v):v is string=>Boolean(v)))];
 const {data:photos}=photoPaths.length?await supabase.storage.from("member-photos").createSignedUrls(photoPaths,3600):{data:[]};const photoByPath=new Map((photos||[]).map(v=>[v.path,v.signedUrl]));
 return <>
  <div className="breadcrumb"><Link href={"/"+locale+"/members"}>{ar?"الأعضاء":"Members"}</Link> / {ar?"طلبات التقديم":"Applications"}</div>
  <section className="page-heading"><div><p className="eyebrow">{ar?"مراجعة الاستمارات":"APPLICATION REVIEW"}</p><h1>{ar?"طلبات الأعضاء":"Member applications"}</h1><p className="page-subtitle">{ar?"راجع البيانات المرسلة. عند الموافقة يتحول الطلب إلى سجل عضو دون إنشاء حساب دخول.":"Review submitted information. Approval creates a member record without creating a login account."}</p></div><span className="role-pill">{applications.length} {ar?"طلب معلق":"pending"}</span></section>
  <LiveWorkspaceStats locale={locale} variant="applications" initialCounts={{members:0,activeMembers:0,applications:totalApplications||0,pendingApplications:applications.length}}/>
  {query.reviewed&&<p className="success-banner" role="status">{query.reviewed==="approve"?(ar?"تمت الموافقة وإضافة البيانات إلى الأعضاء.":"Application approved and added to Members."):(ar?"تم رفض الطلب.":"Application rejected.")}</p>}
  {query.error&&<p className="form-alert" role="alert">{query.error==="create"?(ar?"تعذر إنشاء سجل العضو.":"Could not create the member record."):(ar?"تعذر تحديث الطلب أو تم التعامل معه مسبقاً.":"Could not update this application, or it has already been reviewed.")}</p>}
  {error?<p className="form-alert">{ar?"تعذر تحميل الطلبات.":"Could not load applications."}</p>:!applications.length?<section className="data-panel"><p className="muted">{ar?"لا توجد طلبات معلقة حالياً.":"There are no pending applications."}</p><p><Link className="text-link" href={"/"+locale+"/join-us"}>{ar?"فتح استمارة البيانات":"Open public form"} ↗</Link></p></section>:<section className="data-panel">
   <div className="section-heading"><div><h2>{ar?"الطلبات الجديدة":"New applications"}</h2><p className="page-subtitle"><Link className="text-link" href={"/"+locale+"/join-us"}>{ar?"رابط الاستمارة العامة":"Public form link"}</Link></p></div></div>
   <div className="table-wrap"><table className="data-table"><thead><tr><th>{ar?"الاسم":"Applicant"}</th><th>{ar?"السن":"Age"}</th><th>{ar?"تاريخ الميلاد":"Date of birth"}</th><th>{ar?"العمل":"Work"}</th><th>{ar?"الهاتف":"Phone"}</th><th>{ar?"الدراسة":"Education"}</th><th>{ar?"العنوان":"Address"}</th><th>{ar?"الأقسام":"Departments"}</th><th>{ar?"الإجراء":"Decision"}</th></tr></thead><tbody>{applications.map(app=>{const photo=app.profile_photo_path?photoByPath.get(app.profile_photo_path):null;const departmentNames=(app.member_application_departments||[]).map(item=>Array.isArray(item.departments)?item.departments[0]:item.departments).filter(Boolean).map(d=>ar?d!.name_ar:d!.name_en);return <tr key={app.id}>
    <td><div style={{display:"flex",alignItems:"center",gap:10}}>{photo?<img src={photo} alt="" style={{width:42,height:42,borderRadius:"50%",objectFit:"cover"}}/>:<span className="avatar">{app.full_name.slice(0,1)}</span>}<strong>{app.full_name}</strong></div></td>
    <td>{ageFromDate(app.date_of_birth)??"—"}</td><td dir="ltr" className="member-data-ltr">{app.date_of_birth||"—"}</td><td>{app.job_title||"—"}</td><td dir="ltr" className="member-data-ltr">{app.phone_number}</td>
    <td>{app.is_student?(ar?"طالب":"Student"):"—"}{app.is_student?<small className="muted" style={{display:"block"}}>{[app.university,app.college,app.academic_department].filter(Boolean).join(" · ")||"—"}</small>:null}</td>
    <td>{app.residence_address||"—"}</td><td>{departmentNames.join("، ")||"—"}</td>
    <td><div className="member-tool-actions"><form action={reviewMemberApplication}><input type="hidden" name="locale" value={locale}/><input type="hidden" name="application_id" value={app.id}/><input type="hidden" name="decision" value="approve"/><button className="button" type="submit">{ar?"قبول وإضافة":"Approve & add"}</button></form><form action={reviewMemberApplication}><input type="hidden" name="locale" value={locale}/><input type="hidden" name="application_id" value={app.id}/><input type="hidden" name="decision" value="reject"/><button className="button button-danger" type="submit">{ar?"رفض":"Reject"}</button></form></div></td>
   </tr>})}</tbody></table></div>
  </section>}
 </>;
}
