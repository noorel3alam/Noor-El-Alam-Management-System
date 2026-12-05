"use client";
import {useEffect,useState} from "react";
import {createClient} from "@/lib/supabase/client";
type Counts={members:number;activeMembers:number;applications:number;pendingApplications:number;temporaryMembers?:number;newThisMonth?:number};
type Props={locale:"ar"|"en";initialCounts:Counts;variant?:"dashboard"|"members"|"applications"};
export function LiveWorkspaceStats({locale,initialCounts,variant="dashboard"}:Props){
 const ar=locale==="ar";const [counts,setCounts]=useState<Counts>(initialCounts);const [connected,setConnected]=useState(false);
 useEffect(()=>{
  const supabase=createClient();let debounce:ReturnType<typeof setTimeout>|undefined;let active=true;
  const refresh=async()=>{
   const now=new Date();const monthStart=new Date(now.getFullYear(),now.getMonth(),1).toISOString().slice(0,10);
   const [members,activeMembers,temporaryMembers,newThisMonth,applications,pendingApplications]=await Promise.all([
    supabase.from("members").select("id",{count:"exact",head:true}).is("archived_at",null),
    supabase.from("members").select("id",{count:"exact",head:true}).is("archived_at",null).eq("status","ACTIVE"),
    supabase.from("members").select("id",{count:"exact",head:true}).is("archived_at",null).eq("member_type","TEMPORARY"),
    supabase.from("members").select("id",{count:"exact",head:true}).is("archived_at",null).gte("joined_on",monthStart),
    supabase.from("member_applications").select("id",{count:"exact",head:true}).neq("status","REJECTED"),
    supabase.from("member_applications").select("id",{count:"exact",head:true}).eq("status","PENDING")
   ]);
   if(!active)return;
   setCounts(previous=>({
    members:members.error?previous.members:members.count||0,
    activeMembers:activeMembers.error?previous.activeMembers:activeMembers.count||0,
    temporaryMembers:temporaryMembers.error?previous.temporaryMembers:temporaryMembers.count||0,
    newThisMonth:newThisMonth.error?previous.newThisMonth:newThisMonth.count||0,
    applications:applications.error?previous.applications:applications.count||0,
    pendingApplications:pendingApplications.error?previous.pendingApplications:pendingApplications.count||0
   }));
  };
  const channel=supabase.channel("workspace:metrics",{config:{private:true}})
   .on("broadcast",{event:"metrics_changed"},()=>{
    if(debounce)clearTimeout(debounce);
    debounce=setTimeout(()=>{void refresh();},180);
   })
   .subscribe(status=>{
    setConnected(status==="SUBSCRIBED");
    if(status==="SUBSCRIBED")void refresh();
   });
  return()=>{active=false;if(debounce)clearTimeout(debounce);void supabase.removeChannel(channel);};
 },[]);
 const fmt=(value:number)=>new Intl.NumberFormat(ar?"ar-EG":"en-US").format(value);
 const cards=variant==="applications"?[
  {label:ar?"إجمالي الطلبات":"Total applications",value:counts.applications,note:ar?"كل الاستمارات المستلمة":"All submitted forms"},
  {label:ar?"طلبات قيد المراجعة":"Pending applications",value:counts.pendingApplications,note:ar?"تحتاج إلى قرار":"Awaiting a decision"}
 ]:variant==="members"?[
  {label:ar?"إجمالي الأعضاء":"Total members",value:counts.members,note:ar?"كل السجلات غير المؤرشفة":"All non-archived records"},
  {label:ar?"الأعضاء النشطون":"Active members",value:counts.activeMembers,note:ar?"حالة العضوية الحالية":"Current active status"},
  {label:ar?"أعضاء غير نشطين":"Not currently active",value:Math.max(0,counts.members-counts.activeMembers),note:ar?"غير نشط أو موقوف أو سابق":"Inactive, suspended or former"},
  {label:ar?"أعضاء مؤقتون":"Temporary members",value:counts.temporaryMembers||0,note:ar?"حسب نوع العضوية":"By membership type"},
  {label:ar?"انضموا هذا الشهر":"Joined this month",value:counts.newThisMonth||0,note:ar?"حسب تاريخ الانضمام":"Based on join date"},
  {label:ar?"إجمالي الطلبات":"Total applications",value:counts.applications,note:ar?"كل الاستمارات المستلمة":"All submitted forms"},
  {label:ar?"طلبات قيد المراجعة":"Pending applications",value:counts.pendingApplications,note:ar?"تحتاج إلى قرار":"Awaiting a decision"}
 ]:[
  {label:ar?"إجمالي الأعضاء":"Total members",value:counts.members,note:ar?"كل السجلات غير المؤرشفة":"All non-archived records"},
  {label:ar?"الأعضاء النشطون":"Active members",value:counts.activeMembers,note:ar?"حالة العضوية الحالية":"Current active status"},
  {label:ar?"إجمالي الطلبات":"Total applications",value:counts.applications,note:ar?"كل الاستمارات المستلمة":"All submitted forms"},
  {label:ar?"طلبات قيد المراجعة":"Pending applications",value:counts.pendingApplications,note:ar?"تحتاج إلى قرار":"Awaiting a decision"}
 ];
 return <section className="live-metrics-section" aria-label={ar?"المؤشرات المباشرة":"Live workspace metrics"}>
  <div className="live-metrics-status"><span className={connected?"live-indicator live-indicator-on":"live-indicator"}><i/>{connected?(ar?"مباشر":"Live"):(ar?"جارٍ الاتصال":"Connecting")}</span></div>
  <div className={"stats-grid live-stats-grid"+(variant==="members"?" live-stats-members":"")}>{cards.map(card=><article className="stat-card" key={card.label}><small>{card.label}</small><strong aria-live="polite" aria-atomic="true" className="live-counter">{fmt(card.value)}</strong><span className="muted">{card.note}</span></article>)}</div>
 </section>;
}