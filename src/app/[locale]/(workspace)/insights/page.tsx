import {isLocale} from "@/lib/i18n";
import {requireUser} from "@/lib/auth";
export default async function InsightsPage({params}:{params:Promise<{locale:string}>}) {
 const {locale}=await params;if(!isLocale(locale))return null;const ar=locale==="ar";const {supabase}=await requireUser(locale);
 // Request-time window: analytics should always represent the latest 30 days.
 // eslint-disable-next-line react-hooks/purity
 const since=new Date(Date.now()-30*24*60*60*1000).toISOString();
 const [members,active,permanent,temporary,activities,totalAttendance,presentCount,lateCount,absentCount,excusedCount,leftEarlyCount]=await Promise.all([
  supabase.from("members").select("id",{count:"exact",head:true}).is("archived_at",null),
  supabase.from("members").select("id",{count:"exact",head:true}).is("archived_at",null).eq("status","ACTIVE"),
  supabase.from("members").select("id",{count:"exact",head:true}).is("archived_at",null).eq("member_type","PERMANENT"),
  supabase.from("members").select("id",{count:"exact",head:true}).is("archived_at",null).eq("member_type","TEMPORARY"),
  supabase.from("activities").select("id",{count:"exact",head:true}).is("archived_at",null),
  supabase.from("attendance_records").select("id",{count:"exact",head:true}).gte("recorded_at",since),
  supabase.from("attendance_records").select("id",{count:"exact",head:true}).gte("recorded_at",since).eq("status","PRESENT"),
  supabase.from("attendance_records").select("id",{count:"exact",head:true}).gte("recorded_at",since).eq("status","LATE"),
  supabase.from("attendance_records").select("id",{count:"exact",head:true}).gte("recorded_at",since).eq("status","ABSENT"),
  supabase.from("attendance_records").select("id",{count:"exact",head:true}).gte("recorded_at",since).eq("status","EXCUSED"),
  supabase.from("attendance_records").select("id",{count:"exact",head:true}).gte("recorded_at",since).eq("status","LEFT_EARLY")
 ]);
 const total=members.count||0,activeCount=active.count||0,permanentCount=permanent.count||0,tempCount=temporary.count||0;
 const recordsCount=totalAttendance.count||0,present=presentCount.count||0,late=lateCount.count||0,absent=absentCount.count||0,excused=excusedCount.count||0,leftEarly=leftEarlyCount.count||0;
 const attended=present+late+leftEarly,rate=recordsCount?Math.round(attended/recordsCount*100):0;
 const bars=[{label:ar?"حاضر":"Present",value:present},{label:ar?"متأخر":"Late",value:late},{label:ar?"غائب":"Absent",value:absent},{label:ar?"بعذر":"Excused",value:excused},{label:ar?"انصرف مبكراً":"Left early",value:leftEarly}],max=Math.max(1,...bars.map(x=>x.value));
 return <><section className="page-heading"><div><p className="eyebrow">{ar?"التحليلات":"ANALYTICS"}</p><h1>{ar?"الرؤى والتقارير":"Insights & reports"}</h1><p className="page-subtitle">{ar?"مؤشرات محسوبة مباشرة من سجلات النظام، دون بيانات تجريبية.":"Live metrics calculated from system records. No sample or fabricated data."}</p></div><span className="role-pill">{ar?"آخر 30 يوماً":"Last 30 days"}</span></section>
 <div className="stats-grid"><article className="stat-card"><small>{ar?"إجمالي الأعضاء":"Total members"}</small><strong>{total}</strong></article><article className="stat-card"><small>{ar?"الأعضاء النشطون":"Active members"}</small><strong>{activeCount}</strong><span>{total?Math.round(activeCount/total*100):0}% {ar?"من الإجمالي":"of total"}</span></article><article className="stat-card"><small>{ar?"الأنشطة":"Activities"}</small><strong>{activities.count||0}</strong></article><article className="stat-card"><small>{ar?"سجلات الحضور":"Attendance entries"}</small><strong>{recordsCount}</strong></article></div>
 <div className="detail-grid"><section className="data-panel"><p className="eyebrow">{ar?"توزيع العضوية":"MEMBERSHIP MIX"}</p><h2>{ar?"نوع العضوية":"Membership type"}</h2><div className="metric-row"><div><span>{ar?"دائم":"Permanent"}</span><strong>{permanentCount}</strong></div><div className="metric-track"><span style={{width:(total?permanentCount/total*100:0)+"%"}}/></div></div><div className="metric-row"><div><span>{ar?"مؤقت":"Temporary"}</span><strong>{tempCount}</strong></div><div className="metric-track"><span style={{width:(total?tempCount/total*100:0)+"%"}}/></div></div></section>
 <section className="data-panel"><p className="eyebrow">{ar?"معدل الحضور":"ATTENDANCE RATE"}</p><h2>{ar?"الحضور خلال 30 يوماً":"Attendance over 30 days"}</h2><div className="rate-display"><strong>{rate}%</strong><span>{ar?"حضور أو تأخر أو انصراف مبكر":"Present, late or left early"}</span></div><p className="muted">{recordsCount} {ar?"سجل حضور تم تحليله":"attendance records analyzed"}</p></section></div>
 <section className="data-panel"><p className="eyebrow">{ar?"تفصيل الحضور":"ATTENDANCE BREAKDOWN"}</p><h2>{ar?"الحالات المسجلة":"Recorded statuses"}</h2>{!recordsCount?<div className="empty-state"><p>{ar?"لا توجد سجلات حضور خلال آخر 30 يوماً.":"No attendance records in the last 30 days."}</p></div>:<div className="bar-list">{bars.map(b=><div className="bar-row" key={b.label}><span>{b.label}</span><div className="bar-track"><span style={{width:(b.value/max*100)+"%"}}/></div><strong>{b.value}</strong></div>)}</div>}</section>
 <p className="muted insight-footnote">{ar?"تُخزّن التواريخ بالتوقيت العالمي وتُعرض بتوقيت القاهرة.":"Dates are stored in UTC and presented in Africa/Cairo time."}</p></>;
}