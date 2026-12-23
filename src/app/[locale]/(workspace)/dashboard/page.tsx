import Link from "next/link";
import {isLocale,messages} from "@/lib/i18n";
import {requireUser} from "@/lib/auth";
import {LiveWorkspaceStats} from "@/components/live-workspace-stats";

type RecentMember={id:string;member_number:string|null;first_name:string;middle_name:string|null;last_name:string;status:string;created_at:string};
export default async function DashboardPage({params}:{params:Promise<{locale:string}>}) {
 const {locale:raw}=await params;if(!isLocale(raw))return null;
 const {profile,supabase}=await requireUser(raw);const ar=raw==="ar";const t=messages[raw];
 const monthStart=new Date();monthStart.setDate(1);monthStart.setHours(0,0,0,0);
 const [members,activeMembers,applications,pendingApplications,recentResult,departmentsResult]=await Promise.all([
  supabase.from("members").select("id",{count:"exact",head:true}).is("archived_at",null),
  supabase.from("members").select("id",{count:"exact",head:true}).is("archived_at",null).eq("status","ACTIVE"),
  supabase.from("member_applications").select("id",{count:"exact",head:true}).neq("status","REJECTED"),
  supabase.from("member_applications").select("id",{count:"exact",head:true}).eq("status","PENDING"),
  supabase.from("members").select("id,member_number,first_name,middle_name,last_name,status,created_at").is("archived_at",null).order("created_at",{ascending:false}).limit(6),
  supabase.from("departments").select("id,name_en,name_ar").eq("is_active",true).is("archived_at",null).order("name_en")
 ]);
 const total=members.count||0;
 const recent=(recentResult.data||[]) as RecentMember[];
 const departments=departmentsResult.data||[];
 const deptCounts=await Promise.all(departments.map(async d=>{
  const result=await supabase.from("member_departments").select("member_id",{count:"exact",head:true}).eq("department_id",d.id);
  return {id:d.id,name:ar?d.name_ar:d.name_en,count:result.count||0};
 }));
 const topDepartments=deptCounts.sort((a,b)=>b.count-a.count).slice(0,6);
 const maxDept=Math.max(1,...topDepartments.map(d=>d.count));
 const months=Array.from({length:6},(_,i)=>{const date=new Date(monthStart.getFullYear(),monthStart.getMonth()-(5-i),1);return date;});
 const monthly=await Promise.all(months.map(async date=>{
  const next=new Date(date.getFullYear(),date.getMonth()+1,1);
  const result=await supabase.from("members").select("id",{count:"exact",head:true}).is("archived_at",null).gte("created_at",date.toISOString()).lt("created_at",next.toISOString());
  return {label:new Intl.DateTimeFormat(ar?"ar-EG":"en",{month:"short"}).format(date),value:result.count||0};
 }));
 const maxMonth=Math.max(1,...monthly.map(m=>m.value));
 const chartPoints=monthly.map((m,i)=>({x:32+i*76,y:116-(m.value/maxMonth)*82}));
 const line=chartPoints.map((p,i)=>(i?"L":"M")+p.x+" "+p.y).join(" ");
 const fmt=(n:number)=>new Intl.NumberFormat(ar?"ar-EG":"en-US").format(n);
 const statusLabel=(s:string)=>({ACTIVE:ar?"نشط":"Active",INACTIVE:ar?"غير نشط":"Inactive",SUSPENDED:ar?"موقوف":"Suspended",FORMER_MEMBER:ar?"عضو سابق":"Former",PENDING:ar?"قيد المراجعة":"Pending"}[s]||s);
 const displayName=(m:RecentMember)=>[m.first_name,m.middle_name,m.last_name].filter(Boolean).join(" ");
 return <div className="dashboard-reference">
  <section className="dashboard-welcome"><div><p className="eyebrow">{ar?"مساحة العمل":"YOUR WORKSPACE"}</p><h1>{ar?"مرحباً بعودتك":"Welcome back"}</h1><p>{ar?"إليك ملخصاً حديثاً لحركة الأعضاء وأداء الأقسام.":"Here is the latest overview of your members and departments."}</p></div><span className="role-pill"><span className="status-dot"/>{profile.role==="ADMIN"?t.admin:t.moderator}</span></section>
  <LiveWorkspaceStats locale={raw} initialCounts={{members:total,activeMembers:activeMembers.count||0,applications:applications.count||0,pendingApplications:pendingApplications.count||0}}/>
  <div className="dashboard-main-grid">
   <section className="data-panel dashboard-chart-panel"><div className="dashboard-panel-heading"><div><p className="eyebrow">{ar?"نمو الأعضاء":"MEMBER ACTIVITY"}</p><h2>{ar?"الأعضاء الجدد":"New members"}</h2></div><span className="dashboard-period">{ar?"آخر 6 أشهر":"LAST 6 MONTHS"}</span></div>
    <div className="dashboard-chart"><div className="dashboard-chart-scale"><span>{fmt(maxMonth)}</span><span>{fmt(Math.round(maxMonth/2))}</span><span>0</span></div><svg viewBox="0 0 420 140" role="img" aria-label={ar?"رسم بياني للأعضاء الجدد خلال ستة أشهر":"New members over the last six months"} preserveAspectRatio="none"><defs><linearGradient id="memberArea" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#72bce8" stopOpacity=".28"/><stop offset="100%" stopColor="#c6a66b" stopOpacity="0"/></linearGradient></defs><path d={line+" L 412 128 L 32 128 Z"} fill="url(#memberArea)"/><path d={line} fill="none" stroke="#4ba8df" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>{chartPoints.map((p,i)=><circle key={i} cx={p.x} cy={p.y} r="3.5" fill="#fff" stroke="#4ba8df" strokeWidth="2"/>)}</svg></div>
    <div className="dashboard-chart-labels">{monthly.map(m=><span key={m.label}>{m.label}</span>)}</div>
   </section>
   <section className="data-panel dashboard-departments"><div className="dashboard-panel-heading"><div><p className="eyebrow">{ar?"توزيع الأعضاء":"MEMBER DISTRIBUTION"}</p><h2>{ar?"الأقسام":"Departments"}</h2></div><Link className="text-link" href={"/"+raw+"/departments"}>{ar?"عرض الكل":"View all"} ↗</Link></div>
    {topDepartments.length? <div className="dashboard-department-list">{topDepartments.map((d,i)=><div className="dashboard-department" key={d.id}><div className="dashboard-department-meta"><span>{d.name}</span><strong>{fmt(d.count)}</strong></div><div className="dashboard-progress"><span style={{width:(d.count/maxDept*100)+"%"}} data-tone={i%4}/></div></div>)}</div>:<p className="dashboard-empty">{ar?"لا توجد أقسام نشطة حتى الآن.":"No active departments yet."}</p>}
   </section>
  </div>
  <section className="data-panel dashboard-recent-panel"><div className="dashboard-panel-heading"><div><p className="eyebrow">{ar?"أحدث السجلات":"LATEST RECORDS"}</p><h2>{ar?"الأعضاء المضافون مؤخراً":"Recently added members"}</h2></div><Link className="text-link" href={"/"+raw+"/members"}>{ar?"كل الأعضاء":"All members"} ↗</Link></div>
   <div className="table-wrap"><table className="data-table dashboard-recent-table"><thead><tr><th>{ar?"رقم العضوية":"MEMBER ID"}</th><th>{ar?"الاسم":"NAME"}</th><th>{ar?"تاريخ الإضافة":"DATE ADDED"}</th><th>{ar?"الحالة":"STATUS"}</th><th/></tr></thead><tbody>{recent.map(m=><tr key={m.id}><td><span className="dashboard-member-number">{m.member_number||"—"}</span></td><td><Link className="member-name" href={"/"+raw+"/members/"+m.id}>{displayName(m)}</Link></td><td>{new Intl.DateTimeFormat(ar?"ar-EG":"en",{day:"numeric",month:"short",year:"numeric"}).format(new Date(m.created_at))}</td><td><span className={"status-chip status-"+m.status.toLowerCase()}>{statusLabel(m.status)}</span></td><td><Link className="text-link" href={"/"+raw+"/members/"+m.id}>{ar?"فتح":"Open"} ↗</Link></td></tr>)}</tbody></table></div>
   {!recent.length&&<p className="dashboard-empty">{ar?"لا توجد سجلات أعضاء حتى الآن.":"No member records yet."}</p>}
  </section>
  <section className="dashboard-quick-links"><Link href={"/"+raw+"/attendance"}><span>◷</span><strong>{ar?"تسجيل الحضور":"Record attendance"}</strong><i>↗</i></Link><Link href={"/"+raw+"/members/review"}><span>▤</span><strong>{ar?"مراجعة الطلبات":"Review applications"}</strong><i>↗</i></Link><Link href={"/"+raw+"/members"}><span>＋</span><strong>{ar?"إضافة عضو":"Add a member"}</strong><i>↗</i></Link></section>
 </div>;
}