import Link from "next/link";
import {isLocale,messages} from "@/lib/i18n";
import {requireUser} from "@/lib/auth";
import {LiveWorkspaceStats} from "@/components/live-workspace-stats";
export default async function DashboardPage({params}:{params:Promise<{locale:string}>}) {
 const {locale:raw}=await params;if(!isLocale(raw))return null;const {profile,supabase}=await requireUser(raw);const t=messages[raw];
 const [members,activeMembers,applications,pendingApplications]=await Promise.all([
  supabase.from("members").select("id",{count:"exact",head:true}).is("archived_at",null),
  supabase.from("members").select("id",{count:"exact",head:true}).is("archived_at",null).eq("status","ACTIVE"),
  supabase.from("member_applications").select("id",{count:"exact",head:true}).neq("status","REJECTED"),
  supabase.from("member_applications").select("id",{count:"exact",head:true}).eq("status","PENDING")
 ]);
 const initialCounts={members:members.count||0,activeMembers:activeMembers.count||0,applications:applications.count||0,pendingApplications:pendingApplications.count||0};
 return <><section className="page-heading"><div><p className="eyebrow">{raw==="ar"?"مساحة العمل":"YOUR WORKSPACE"}</p><h1>{t.welcome}</h1><p className="page-subtitle">{raw==="ar"?"مساحة منظمة لإدارة فريق نور العالم.":"A connected workspace for the people and work behind Noor El Alam."}</p></div><span className="role-pill"><span className="status-dot"/>{profile.role==="ADMIN"?t.admin:t.moderator}</span></section>
 <LiveWorkspaceStats locale={raw} initialCounts={initialCounts}/>
 <section className="welcome-panel"><div className="welcome-copy"><span className="welcome-kicker">NOOR EL ALAM · MANAGEMENT SYSTEM</span><h2>{raw==="ar"?"كل عمل عظيم يبدأ بفريق متصل.":"Great work begins with a connected team."}</h2><p>{raw==="ar"?"إدارة الأعضاء والحضور والرؤى من مساحة عمل واحدة.":"Manage members, attendance and real operational insights in one place."}</p></div><div className="welcome-art" aria-hidden="true"><span className="art-ring ring-one"/><span className="art-ring ring-two"/><span className="art-star">✳</span></div></section>
 <section className="section-heading"><div><p className="eyebrow">{raw==="ar"?"ابدأ من هنا":"GET STARTED"}</p><h2>{raw==="ar"?"إدارة الفريق":"Team operations"}</h2></div></section>
 <div className="foundation-grid"><Link className="foundation-card" href={"/"+raw+"/members"}><span className="foundation-icon">♙</span><div><h3>{raw==="ar"?"الأعضاء":"Members"}</h3><p>{raw==="ar"?"إضافة الأعضاء وتحديث بياناتهم وحالاتهم.":"Create, search and maintain member records."}</p><span className="card-status">{raw==="ar"?"فتح الوحدة":"OPEN MODULE"} ↗</span></div></Link><Link className="foundation-card" href={"/"+raw+"/attendance"}><span className="foundation-icon">▣</span><div><h3>{raw==="ar"?"الحضور":"Attendance"}</h3><p>{raw==="ar"?"إنشاء الأنشطة وتسجيل الحضور ومراجعته.":"Create sessions and record attendance."}</p><span className="card-status">{raw==="ar"?"فتح الوحدة":"OPEN MODULE"} ↗</span></div></Link><Link className="foundation-card" href={"/"+raw+"/insights"}><span className="foundation-icon">⌁</span><div><h3>{raw==="ar"?"الرؤى والتقارير":"Insights & reports"}</h3><p>{raw==="ar"?"متابعة مؤشرات الأعضاء والحضور الفعلية.":"Review live member and attendance metrics."}</p><span className="card-status">{raw==="ar"?"فتح الوحدة":"OPEN MODULE"} ↗</span></div></Link></div></>;
}