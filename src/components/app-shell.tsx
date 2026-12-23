"use client";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {useEffect,useState} from "react";
import type {AppRole,AppTheme} from "@/lib/auth";
import {signOut} from "@/app/[locale]/(workspace)/actions";

type Props={locale:"en"|"ar";name:string;role:AppRole;preferredTheme:AppTheme;logoUrl:string|null;children:React.ReactNode};
type IconName="overview"|"members"|"attendance"|"activities"|"productions"|"tasks"|"insights"|"evaluations"|"admin"|"settings"|"profile"|"signout"|"departments";
const copy={en:{workspace:"WORKSPACE",overview:"Overview",profile:"Profile & preferences",settings:"Organization settings",admin:"Administrator",moderator:"Moderator",signOut:"Sign out",theme:"Light mode",language:"Language",workspaceLabel:"TEAM WORKSPACE",people:"PEOPLE",operations:"OPERATIONS",insights:"INSIGHTS",administration:"ADMINISTRATION",account:"ACCOUNT",members:"Members",departments:"Departments",attendance:"Attendance",activities:"Activities",productions:"Productions",tasks:"Tasks & assignments",evaluations:"Evaluations",reports:"Reports & analytics",users:"Users & permissions",coming:"Soon",menu:"Open navigation",close:"Close navigation",brand:"MANAGEMENT WORKSPACE"},ar:{workspace:"مساحة العمل",overview:"نظرة عامة",profile:"الملف الشخصي والتفضيلات",settings:"إعدادات المؤسسة",admin:"مدير النظام",moderator:"مشرف",signOut:"تسجيل الخروج",theme:"الوضع الفاتح",language:"اللغة",workspaceLabel:"مساحة عمل الفريق",people:"الأفراد",operations:"العمليات",insights:"المؤشرات",administration:"الإدارة",account:"الحساب",members:"الأعضاء",departments:"الأقسام",attendance:"الحضور والانصراف",activities:"الأنشطة",productions:"الإنتاجات",tasks:"المهام والتكليفات",evaluations:"التقييمات",reports:"التقارير والتحليلات",users:"المستخدمون والصلاحيات",coming:"قريباً",menu:"فتح القائمة",close:"إغلاق القائمة",brand:"مساحة الإدارة"} } as const;
function NavIcon({name}:{name:IconName}){
 const common={width:18,height:18,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.7,strokeLinecap:"round" as const,strokeLinejoin:"round" as const,"aria-hidden":true as const};
 const paths:Record<IconName,React.ReactNode>={
  overview:<><rect x="3.5" y="3.5" width="7" height="7" rx="1"/><rect x="13.5" y="3.5" width="7" height="7" rx="1"/><rect x="3.5" y="13.5" width="7" height="7" rx="1"/><rect x="13.5" y="13.5" width="7" height="7" rx="1"/></>,
  departments:<><rect x="3.5" y="4" width="7" height="6.5" rx="1.4"/><rect x="13.5" y="4" width="7" height="6.5" rx="1.4"/><rect x="8.5" y="14" width="7" height="6" rx="1.4"/><path d="M7 10.5v1.2a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-1.2M12 12.7V14"/></>,
  members:<><circle cx="9" cy="8" r="3"/><path d="M3.5 20v-1.2A4.8 4.8 0 0 1 8.3 14h1.4a4.8 4.8 0 0 1 4.8 4.8V20"/><path d="M16 5.3a3 3 0 0 1 0 5.8M17 14.2a4.8 4.8 0 0 1 3.5 4.6V20"/></>,
  attendance:<><rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M7.5 3.5v3M16.5 3.5v3M3.5 9.5h17M8 14l2.2 2.2L16 11"/></>,
  activities:<><path d="M3.5 12h3l2-5 4 10 2.5-6 1.5 1h4"/><path d="M4 5.5h16v13H4z" opacity=".35"/></>,
  productions:<><path d="M4 8.5h16v11H4z"/><path d="m4 8.5 2-5h5l-2 5M12 8.5l2-5h5l-2 5M8 12v4M12 12v4M16 12v4"/></>,
  tasks:<><rect x="5" y="4.5" width="14" height="16" rx="2"/><path d="M9 4.5v-1h6v1M8.5 11h7M8.5 15h4.5"/></>,
  insights:<><path d="M4 19.5V4.5M4 19.5h16"/><path d="M7 16v-3M11 16V8M15 16v-5M19 16V6"/></>,
  evaluations:<><path d="M7 3.5h10l3 3v14H4v-17z"/><path d="M14 3.5v4h6M8 12h8M8 16h5M8 8h2"/></>,
  admin:<><path d="M12 3.5 20 7v5c0 4.5-3.2 7.3-8 9-4.8-1.7-8-4.5-8-9V7z"/><path d="m9 12 2 2 4-4"/></>,
  settings:<><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.1 1.8-1.8 1.8-1.8-1.1-.1-.1-1.3.5-.5 2.1h-2.6l-.5-2.1-1.3-.5-1.9 1.1-1.8-1.8L7 15l-.5-1.3-2.1-.5v-2.6l2.1-.5L7 8.8 5.9 7l1.8-1.8 1.9 1.1 1.3-.5.5-2.1H14l.5 2.1 1.3.5 1.8-1.1L19.4 7l-1.1 1.8.5 1.3 2.1.5v2.6l-2.1.5z"/></>,
  profile:<><circle cx="12" cy="8" r="3.2"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></>,
  signout:<><path d="M10 17l5-5-5-5M15 12H3.5"/><path d="M12 4h7.5v16H12"/></>
 };
 return <svg {...common}>{paths[name]}</svg>;
}
export function AppShell({locale,name,role,logoUrl,children}:Props){
 const t=copy[locale],pathname=usePathname(),[menuOpen,setMenuOpen]=useState(false);
 const signOutAction=signOut.bind(null,locale),otherLocale=locale==="ar"?"en":"ar",localizedPath=pathname.replace(/^\/(en|ar)(?=\/|$)/,"/"+otherLocale);
 useEffect(()=>{document.documentElement.dataset.theme="light";document.documentElement.style.colorScheme="light"},[]);
 useEffect(()=>{setMenuOpen(false)},[pathname]);
 useEffect(()=>{if(!menuOpen)return;const close=(e:KeyboardEvent)=>{if(e.key==="Escape")setMenuOpen(false)};const previousOverflow=document.body.style.overflow;document.body.style.overflow="hidden";window.addEventListener("keydown",close);return()=>{document.body.style.overflow=previousOverflow;window.removeEventListener("keydown",close)}},[menuOpen]);
 const active=(path:string)=>pathname===("/"+locale+path)||pathname.startsWith("/"+locale+path+"/");
 const groups:{label:string;items:{label:string;path?:string;icon:IconName}[]}[]=[
  {label:t.workspace,items:[{label:t.overview,path:"/dashboard",icon:"overview"}]},
  {label:t.people,items:[{label:t.members,path:"/members",icon:"members"},{label:t.departments,path:"/departments",icon:"departments"},{label:t.attendance,path:"/attendance",icon:"attendance"}]},
  {label:t.operations,items:[{label:t.activities,path:"/activities",icon:"activities"},{label:t.productions,path:"/productions",icon:"productions"},{label:t.tasks,path:"/tasks",icon:"tasks"}]},
  {label:t.insights,items:[{label:t.evaluations,icon:"evaluations"},{label:t.reports,path:"/insights",icon:"insights"}]},
  {label:t.administration,items:[{label:t.users,path:"/users",icon:"admin"}]}
 ];
 const currentLabel=active("/settings")?t.settings:active("/profile")?t.profile:(groups.flatMap(g=>g.items).find(i=>i.path&&active(i.path))?.label||t.overview);
 return <div className="app-frame">
  {menuOpen&&<button className="sidebar-backdrop" type="button" aria-label={t.close} onClick={()=>setMenuOpen(false)}/>}
  <aside id="workspace-navigation" className={menuOpen?"sidebar sidebar-open":"sidebar"}>
   <div className="sidebar-mobile-heading"><span>{t.workspace}</span><button type="button" className="sidebar-close-button" aria-label={t.close} onClick={()=>setMenuOpen(false)}><span aria-hidden="true">×</span></button></div>
   <Link href={"/"+locale+"/dashboard"} className="brand-lockup" aria-label="Noor El Alam home" onClick={()=>setMenuOpen(false)}>
    {logoUrl?<img className="brand-mark brand-logo-image" src={logoUrl} alt=""/>:<span className="brand-mark" aria-hidden="true">ن</span>}
    <span className="brand-copy"><strong>{locale==="ar"?"نور العالم":"NOOR EL ALAM"}</strong><small>{t.brand}</small></span>
   </Link>
   <nav className="side-nav" aria-label={t.workspace}>
    {groups.map(group=><section className="nav-group" key={group.label}><div className="nav-group-label">{group.label}</div>{group.items.map(item=>item.path?
     <Link key={item.label} title={item.label} aria-label={item.label} aria-current={active(item.path)?"page":undefined} className={active(item.path)?"nav-link active":"nav-link"} href={"/"+locale+item.path} onClick={()=>setMenuOpen(false)}><NavIcon name={item.icon}/><span>{item.label}</span>{active(item.path)&&<span className="nav-active-dot"/>}</Link>:
     <div key={item.label} title={item.label+" — "+t.coming} aria-label={item.label+" — "+t.coming} className="nav-link nav-link-disabled" aria-disabled="true"><NavIcon name={item.icon}/><span>{item.label}</span><span className="nav-coming">{t.coming}</span></div>)}</section>)}
    <section className="nav-group nav-account-group"><div className="nav-group-label">{t.account}</div>
     <Link title={t.settings} aria-label={t.settings} className={active("/settings")?"nav-link active":"nav-link"} href={"/"+locale+"/settings"} onClick={()=>setMenuOpen(false)}><NavIcon name="settings"/><span>{t.settings}</span></Link>
     <Link title={t.profile} aria-label={t.profile} className={active("/profile")?"nav-link active":"nav-link"} href={"/"+locale+"/profile"} onClick={()=>setMenuOpen(false)}><NavIcon name="profile"/><span>{t.profile}</span></Link>
    </section>
   </nav>
   <div className="sidebar-footer"><div className="sidebar-footer-note"><span className="footer-status-dot"/>{t.workspaceLabel}</div>
    <div className="user-mini"><span className="avatar">{(name.trim()[0]||"N").toLocaleUpperCase(locale)}</span><span className="user-mini-copy"><strong>{name}</strong><small>{role==="ADMIN"?t.admin:t.moderator}</small></span></div>
    <form action={signOutAction}><button className="signout-button" type="submit"><NavIcon name="signout"/>{t.signOut}</button></form>
   </div>
  </aside>
  <div className="main-column">
   <header className="app-topbar"><div className="topbar-leading"><button className="mobile-menu-toggle" type="button" aria-label={menuOpen?t.close:t.menu} aria-expanded={menuOpen} aria-controls="workspace-navigation" onClick={()=>setMenuOpen(v=>!v)}><span/><span/><span/></button><div className="topbar-context"><span className="eyebrow">{t.workspaceLabel}</span><span className="topbar-divider">/</span><span>{currentLabel}</span></div></div>
    <div className="topbar-actions"><Link className="topbar-profile" href={"/"+locale+"/profile"} onClick={()=>setMenuOpen(false)}><span className="topbar-avatar">{(name.trim()[0]||"N").toLocaleUpperCase(locale)}</span><span className="topbar-profile-copy"><strong>{name}</strong><small>{role==="ADMIN"?t.admin:t.moderator}</small></span></Link><Link className="language-switch" onClick={()=>setMenuOpen(false)} href={localizedPath} hrefLang={otherLocale} aria-label={t.language}>{locale==="ar"?"EN":"عربي"}</Link></div>
   </header>
   <main className="content-area">{children}</main>
   <footer className="app-footer"><span>NOOR EL ALAM</span><span>© {new Date().getFullYear()}</span></footer>
  </div>
 </div>;
}
