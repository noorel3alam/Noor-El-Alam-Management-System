import Link from "next/link";
import {isLocale} from "@/lib/i18n";
import {requireUser} from "@/lib/auth";
import {LiveWorkspaceStats} from "@/components/live-workspace-stats";
import {MembersActions} from "./members-actions";
export default async function MembersPage({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<{created?:string;warning?:string;error?:string;archived?:string;imported?:string;skipped?:string}>}) {
 const {locale}=await params;if(!isLocale(locale))return null;const q=await searchParams,{supabase}=await requireUser(locale),ar=locale==="ar";
 const start=new Date();start.setDate(1);start.setHours(0,0,0,0);const date=start.toISOString().slice(0,10);
 const [all,active,temp,newMonth,apps,pending,depts]=await Promise.all([
  supabase.from("members").select("id",{count:"exact",head:true}).is("archived_at",null),
  supabase.from("members").select("id",{count:"exact",head:true}).is("archived_at",null).eq("status","ACTIVE"),
  supabase.from("members").select("id",{count:"exact",head:true}).is("archived_at",null).eq("member_type","TEMPORARY"),
  supabase.from("members").select("id",{count:"exact",head:true}).is("archived_at",null).gte("joined_on",date),
  supabase.from("member_applications").select("id",{count:"exact",head:true}).neq("status","REJECTED"),
  supabase.from("member_applications").select("id",{count:"exact",head:true}).eq("status","PENDING"),
  supabase.from("departments").select("id",{count:"exact",head:true}).eq("is_active",true).is("archived_at",null)
 ]);
 const total=all.count||0;
 return <>
 <section className="page-heading"><div><p className="eyebrow">{ar?"إدارة الأفراد":"PEOPLE MANAGEMENT"}</p><h1>{ar?"الأعضاء":"Members"}</h1><p className="page-subtitle">{ar?"إدارة بيانات الأعضاء وطلبات الانضمام والأقسام من مكان واحد.":"Manage member records, applications and department assignments from one place."}</p></div><div className="member-tool-actions"><Link className="button" href={"/"+locale+"/members/directory"}>{ar?"عرض جدول الأعضاء":"View member table"} ↗</Link><Link className="button button-secondary" href={"/"+locale+"/members/new"}>{ar?"إضافة عضو":"Add member"} +</Link></div></section>
 {q.created==="1"&&<p className="success-banner" role="status">{ar?"تم إنشاء العضو بنجاح.":"Member created successfully."}{q.warning==="phone"?(ar?" تعذر حفظ الهاتف.":" Phone could not be saved."):q.warning==="photo"?(ar?" تعذر حفظ الصورة؛ يمكنك رفعها لاحقاً.":" Photo upload failed; you can upload it later."):null}</p>}
 {q.archived==="1"&&<p className="success-banner">{ar?"تمت أرشفة العضو.":"Member archived."}</p>}
 {q.imported!==undefined&&<p className="success-banner">{ar?"تم استيراد":"Imported"} {q.imported} {ar?"عضو":"members"}. {Number(q.skipped||0)>0?(ar?"تم تخطي":"Skipped")+" "+q.skipped:""}</p>}
 {q.error&&<p className="form-alert" role="alert">{q.error==="duplicate"?(ar?"الرقم القومي مسجل بالفعل لعضو آخر.":"This national ID is already assigned to another member."):ar?"تعذر حفظ بيانات العضو. تحقق من الحقول.":"Could not save the member. Check the fields."}</p>}
 <LiveWorkspaceStats locale={locale} variant="members" initialCounts={{members:total,activeMembers:active.count||0,temporaryMembers:temp.count||0,newThisMonth:newMonth.count||0,applications:apps.count||0,pendingApplications:pending.count||0}}/>
 <section className="data-panel"><div className="section-heading"><div><p className="eyebrow">{ar?"إجراءات سريعة":"QUICK ACTIONS"}</p><h2>{ar?"إدارة الأعضاء":"Member management"}</h2><p className="page-subtitle">{ar?"جدول الأعضاء يتم تحميله بشكل مستقل وبصفحات للحفاظ على سرعة هذه الصفحة.":"The member table loads separately in small pages to keep this overview fast."}</p></div></div>
 <div className="foundation-grid">
 <Link className="foundation-card" href={"/"+locale+"/members/directory"}><span className="eyebrow">{ar?"دليل الأعضاء":"DIRECTORY"}</span><strong>{ar?"جدول الأعضاء":"Member table"}</strong><p>{ar?"بحث وفلاتر وفتح ملفات الأعضاء.":"Search, filter and open member profiles."}</p><span className="text-link">{ar?"عرض "+total+" عضو":"View "+total+" members"} ↗</span></Link>
 <Link className="foundation-card" href={"/"+locale+"/members/new"}><span className="eyebrow">{ar?"إضافة مباشرة":"MANUAL ENTRY"}</span><strong>{ar?"إضافة عضو جديد":"Add a member"}</strong><p>{ar?"إدخال البيانات والصورة واختيار عدة أقسام.":"Create a record, upload a photo and assign multiple departments."}</p><span className="text-link">{ar?"فتح نموذج الإضافة":"Open member form"} ↗</span></Link>
 <Link className="foundation-card" href={"/"+locale+"/members/review"}><span className="eyebrow">{ar?"طلبات الانضمام":"APPLICATIONS"}</span><strong>{ar?"مراجعة الطلبات":"Review applications"}</strong><p>{ar?"مراجعة الطلبات الجديدة واتخاذ قرار القبول أو الرفض.":"Review incoming applications and approve or reject submissions."}</p><span className="text-link">{ar?"المعلقة: ":"Pending: "}{pending.count||0} ↗</span></Link>
 <Link className="foundation-card" href={"/"+locale+"/members/data"}><span className="eyebrow">{ar?"إدارة البيانات":"DATA TOOLS"}</span><strong>{ar?"استيراد وتصدير":"Import & export"}</strong><p>{ar?"استيراد Excel وتصدير Excel أو PDF.":"Import spreadsheets and export member data."}</p><span className="text-link">{ar?"فتح الأدوات":"Open data tools"} ↗</span></Link>
 </div></section>
 <section className="data-panel"><div className="section-heading"><div><p className="eyebrow">{ar?"نموذج الانضمام العام":"PUBLIC APPLICATION FORM"}</p><h2>{ar?"مشاركة رابط الاستمارة":"Share the application form"}</h2><p className="page-subtitle">{ar?"أرسل الرابط للمتقدمين. الطلبات لا تنشئ حسابات دخول.":"Send this public link to applicants. Submissions do not create login accounts."}</p></div></div><MembersActions locale={locale}/></section>
 <section className="data-panel"><div className="section-heading"><div><p className="eyebrow">{ar?"الأقسام":"DEPARTMENTS"}</p><h2>{ar?"توزيع العضوية":"Department coverage"}</h2><p className="page-subtitle">{ar?"يمكن إسناد العضو إلى أكثر من قسم.":"A member can belong to multiple departments."}</p></div><span className="role-pill">{depts.count||0} {ar?"قسم نشط":"active departments"}</span></div><Link className="button button-secondary" href={"/"+locale+"/departments"}>{ar?"إدارة الأقسام":"Manage departments"} ↗</Link></section>
 </>;
}