import Link from "next/link";
import {redirect,notFound} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {isLocale} from "@/lib/i18n";
import {MemberPhotoUploader} from "./member-photo-uploader";

export default async function MemberPortalPage({params}:{params:Promise<{locale:string}>}) {
  const {locale}=await params;if(!isLocale(locale))notFound();
  const ar=locale==="ar";
  const supabase=await createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user)redirect("/"+locale+"/login");
  const {data:systemUser}=await supabase.from("system_users").select("is_active").eq("id",user.id).maybeSingle();
  if(!systemUser?.is_active){await supabase.auth.signOut();redirect("/"+locale+"/login?error=inactive");}
  const {data:member,error}=await supabase.from("members").select("id,first_name,middle_name,last_name,preferred_name,status,member_type,created_at,profile_photo_path,member_phones(phone_number,is_primary),member_departments(departments(name_en,name_ar)),member_teams(teams(name_en,name_ar,departments(name_en,name_ar)))").eq("auth_user_id",user.id).maybeSingle();
  if(error||!member) {
    return <main className="container"><section className="profile-panel"><p className="eyebrow">{ar?"بوابة العضو":"MEMBER PORTAL"}</p><h1>{ar?"لم يتم العثور على طلب عضوية":"No membership application found"}</h1><p>{ar?"تواصل مع فريق الإدارة للمساعدة.":"Contact the team if you believe this is an error."}<br/><Link href={"/"+locale+"/login"}>{ar?"العودة لتسجيل الدخول":"Back to sign in"}</Link></p></section></main>;
  }
  const name=[member.preferred_name||member.first_name,member.middle_name,member.last_name].filter(Boolean).join(" ");
  const {data:photoData}=member.profile_photo_path?await supabase.storage.from("member-photos").createSignedUrl(member.profile_photo_path,3600):{data:null};
  const departments=(member.member_departments||[]).map((item)=>Array.isArray(item.departments)?item.departments[0]:item.departments).filter(Boolean);
  const teams=(member.member_teams||[]).map((item)=>Array.isArray(item.teams)?item.teams[0]:item.teams).filter(Boolean);
  const pending=member.status==="PENDING";
  const approved=member.status==="ACTIVE";
  const state=pending?(ar?"قيد المراجعة":"Pending review"):approved?(ar?"تم اعتماد العضوية":"Membership approved"):(ar?"يرجى التواصل مع الإدارة":"Contact the administration");
  return <main className="container">
    <section className="page-heading"><div><p className="eyebrow">{ar?"بوابة أعضاء نور العالم":"NOOR EL ALAM MEMBER PORTAL"}</p><h1>{ar?"مرحباً، ":"Welcome, "}{name}</h1><p className="page-subtitle">{ar?"يمكنك متابعة حالة طلب العضوية من هنا.":"You can track your membership application here."}</p></div><form action={"/"+locale+"/member/signout"} method="post"><button className="button button-secondary" type="submit">{ar?"تسجيل الخروج":"Sign out"}</button></form></section>
    <section className="profile-panel">
      <span className={"status-chip status-"+member.status.toLowerCase()}>{state}</span>
      <h2>{pending?(ar?"تم استلام طلبك بنجاح":"Your application has been received"):approved?(ar?"أصبحت عضواً معتمداً":"Your membership is active"):(ar?"طلبك يحتاج إلى مراجعة":"Your application needs attention")}</h2>
      <p>{pending?(ar?"سيقوم فريق الإدارة بمراجعة بياناتك. ستظهر حالة العضوية هنا بعد اتخاذ القرار.":"An administrator will review your details. This page will update when a decision is made."):(ar?"للاستفسارات، تواصل مع إدارة نور العالم.":"For questions, contact Noor El Alam administration.")}</p>
      <MemberPhotoUploader locale={locale} currentPhotoUrl={photoData?.signedUrl||null}/>
      <div className="profile-meta">
        <div className="meta-item"><small>{ar?"الاسم":"Name"}</small><strong>{name}</strong></div>
        <div className="meta-item"><small>{ar?"البريد الإلكتروني":"Email"}</small><strong>{user.email||"—"}</strong></div>
        <div className="meta-item"><small>{ar?"رقم الهاتف":"Phone"}</small><strong>{(member.member_phones||[]).map(p=>p.phone_number).join(" · ")||"—"}</strong></div>
        <div className="meta-item"><small>{ar?"تاريخ تقديم الطلب":"Application date"}</small><strong>{new Date(member.created_at).toLocaleDateString(ar?"ar-EG":"en-GB",{timeZone:"Africa/Cairo"})}</strong></div>
        <div className="meta-item"><small>{ar?"الأقسام":"Departments"}</small><strong>{departments.map((d)=>ar?d.name_ar:d.name_en).join(" · ")||"—"}</strong></div>
        <div className="meta-item"><small>{ar?"الفرق":"Teams"}</small><strong>{teams.map((t)=>ar?t.name_ar:t.name_en).join(" · ")||"—"}</strong></div>
      </div>
    </section>
  </main>;
}
