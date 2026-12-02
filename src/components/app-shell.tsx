"use client";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {useEffect,useState} from "react";
import type {AppRole,AppTheme} from "@/lib/auth";
import {signOut} from "@/app/[locale]/dashboard/actions";
type Props={locale:"en"|"ar";name:string;role:AppRole;preferredTheme:AppTheme;children:React.ReactNode};
const copy={en:{workspace:"WORKSPACE",overview:"Overview",profile:"Profile & preferences",admin:"Administrator",moderator:"Moderator",signOut:"Sign out",theme:"Theme",language:"Language",brandLine:"THE ART OF WORKING TOGETHER",workspaceLabel:"TEAM WORKSPACE"},ar:{workspace:"مساحة العمل",overview:"نظرة عامة",profile:"الملف الشخصي والتفضيلات",admin:"مدير النظام",moderator:"مشرف",signOut:"تسجيل الخروج",theme:"المظهر",language:"اللغة",brandLine:"فن العمل معاً",workspaceLabel:"مساحة عمل الفريق"}} as const;
export function AppShell({locale,name,role,preferredTheme,children}:Props) {
 const t=copy[locale];const pathname=usePathname();const [theme,setTheme]=useState<AppTheme>(preferredTheme||"system");
 const signOutAction=signOut.bind(null,locale);
 useEffect(()=>{document.documentElement.dataset.theme=theme;try{localStorage.setItem("noor-theme",theme)}catch{/* session-only preference */}},[theme]);
 useEffect(()=>{try{const stored=localStorage.getItem("noor-theme");if(stored==="light"||stored==="dark"||stored==="system")setTheme(stored)}catch{/* storage unavailable */}},[]);
 const otherLocale=locale==="ar"?"en":"ar";const localizedPath=pathname.replace(/^\/(en|ar)(?=\/|$)/,"/"+otherLocale);
 return <div className="app-frame">
  <aside className="sidebar">
   <Link href={"/"+locale+"/dashboard"} className="brand-lockup" aria-label="Noor El Alam home"><span className="brand-mark" aria-hidden="true">ن</span><span className="brand-copy"><strong>{locale==="ar"?"نور العالم":"NOOR EL ALAM"}</strong><small>{locale==="ar"?"نظام الإدارة":"MANAGEMENT SYSTEM"}</small></span></Link>
   <div className="sidebar-caption">{t.workspace}</div>
   <nav className="side-nav" aria-label={t.workspace}><Link className={pathname.endsWith("/dashboard")?"nav-link active":"nav-link"} href={"/"+locale+"/dashboard"}><span className="nav-icon" aria-hidden="true">⌂</span><span>{t.overview}</span></Link><Link className={pathname.endsWith("/profile")?"nav-link active":"nav-link"} href={"/"+locale+"/profile"}><span className="nav-icon" aria-hidden="true">◎</span><span>{t.profile}</span></Link></nav>
   <div className="sidebar-footer"><div className="brand-line">{t.brandLine}</div><div className="user-mini"><span className="avatar">{(name.trim()[0]||"N").toLocaleUpperCase(locale)}</span><span className="user-mini-copy"><strong>{name}</strong><small>{role==="ADMIN"?t.admin:t.moderator}</small></span></div><form action={signOutAction}><button className="signout-button" type="submit"><span aria-hidden="true">↗</span>{t.signOut}</button></form></div>
  </aside>
  <div className="main-column"><header className="app-topbar"><div className="topbar-context"><span className="eyebrow">{t.workspaceLabel}</span><span className="topbar-divider">/</span><span>{t.overview}</span></div><div className="topbar-actions"><label className="sr-only" htmlFor="theme-select">{t.theme}</label><select id="theme-select" className="topbar-select" value={theme} onChange={event=>setTheme(event.target.value as AppTheme)} aria-label={t.theme}><option value="system">{locale==="ar"?"حسب الجهاز":"System"}</option><option value="light">{locale==="ar"?"فاتح":"Light"}</option><option value="dark">{locale==="ar"?"داكن":"Dark"}</option></select><Link className="language-switch" href={localizedPath} hrefLang={otherLocale} aria-label={t.language}>{locale==="ar"?"EN":"عربي"}</Link></div></header><main className="content-area">{children}</main><footer className="app-footer"><span>NOOR EL ALAM</span><span>© {new Date().getFullYear()}</span></footer></div>
 </div>;
}