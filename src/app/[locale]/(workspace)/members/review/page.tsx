import Link from "next/link";
import {notFound} from "next/navigation";
import {isLocale} from "@/lib/i18n";
import {requireUser} from "@/lib/auth";
import {reviewMemberApplication} from "../review-actions";

type Application={id:string;first_name:string;middle_name:string|null;last_name:string;preferred_name:string|null;date_of_birth:string|null;national_id:string|null;created_at:string;member_phones:{phone_number:string;is_primary:boolean}[]|null};

export default async function MemberReviewPage({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<{reviewed?:string;error?:string}>}) {
  const {locale}=await params;if(!isLocale(locale))notFound();
  const ar=locale==="ar";const query=await searchParams;
  const {supabase,profile}=await requireUser(locale);
  const {data,error}=await supabase.from("members").select("id,first_name,middle_name,last_name,preferred_name,date_of_birth,national_id,created_at,member_phones(phone_number,is_primary)").eq("status","PENDING").is("archived_at",null).order("created_at",{ascending:true});
  const applications=(data||[]) as Application[];
  return <>
    <div className="breadcrumb"><Link href={"/"+locale+"/members"}>{ar?"الأعضاء":"Members"}</Link> / {ar?"طلبات العضوية":"Applications"}</div>
    <section className="page-heading"><div><p className="eyebrow">{ar?"مراجعة الطلبات":"APPLICATION REVIEW"}</p><h1>{ar?"طلبات العضوية الجديدة":"Membership applications"}</h1><p className="page-subtitle">{ar?"راجع بيانات المتقدم ثم اعتمد العضوية أو ارفض الطلب.":"Review each applicant, then approve or reject the membership request."}</p></div><span className="role-pill">{applications.length} {ar?"طلب":"pending"}</span></section>
    {query.reviewed&&<p className="success-banner" role="status">{query.reviewed==="approve"?(ar?"تم اعتماد العضوية.":"Membership approved."):(ar?"تم رفض الطلب.":"Application rejected.")}</p>}
    {query.error&&<p className="form-alert" role="alert">{ar?"تعذر تحديث الطلب أو تم التعامل معه مسبقاً.":"Could not update this application, or it has already been reviewed."}</p>}
    {error?<p className="form-alert">{ar?"تعذر تحميل الطلبات.":"Could not load applications."}</p>:!applications.length?<section className="data-panel"><p className="muted">{ar?"لا توجد طلبات معلقة حالياً.":"There are no pending applications."}</p></section>:<section className="data-panel"><div className="table-wrap"><table className="data-table"><thead><tr><th>{ar?"الاسم":"Applicant"}</th><th>{ar?"الهاتف":"Phone"}</th><th>{ar?"تاريخ الميلاد":"Date of birth"}</th><th>{ar?"الرقم القومي":"National ID"}</th><th>{ar?"تاريخ الطلب":"Submitted"}</th><th>{ar?"الإجراء":"Decision"}</th></tr></thead><tbody>{applications.map(m=>{const name=[m.preferred_name||m.first_name,m.middle_name,m.last_name].filter(Boolean).join(" ");return <tr key={m.id}><td><Link className="text-link" href={"/"+locale+"/members/"+m.id}>{name}</Link></td><td dir="ltr" className="member-data-ltr">{(m.member_phones||[]).map(p=>p.phone_number).join(", ")||"—"}</td><td dir="ltr">{m.date_of_birth||"—"}</td><td dir="ltr">{m.national_id||"—"}</td><td>{new Date(m.created_at).toLocaleDateString(ar?"ar-EG":"en-GB",{timeZone:"Africa/Cairo"})}</td><td><div className="member-tool-actions"><form action={reviewMemberApplication}><input type="hidden" name="locale" value={locale}/><input type="hidden" name="member_id" value={m.id}/><input type="hidden" name="decision" value="approve"/><button className="button" type="submit">{ar?"اعتماد":"Approve"}</button></form><form action={reviewMemberApplication}><input type="hidden" name="locale" value={locale}/><input type="hidden" name="member_id" value={m.id}/><input type="hidden" name="decision" value="reject"/><button className="button button-danger" type="submit">{ar?"رفض":"Reject"}</button></form></div></td></tr>})}</tbody></table></div></section>}
  </>;
}
