import {AppShell} from "@/components/app-shell";
import {isLocale,messages} from "@/lib/i18n";
import {requireUser} from "@/lib/auth";
import {updatePreferences} from "./actions";
export default async function ProfilePage({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<{saved?:string;error?:string}>}) {
 const {locale:raw}=await params;if(!isLocale(raw))return null;
 const query=await searchParams;const {user,profile}=await requireUser(raw);const t=messages[raw];
 return <AppShell locale={raw} name={profile.full_name||user.email||"System user"} role={profile.role} preferredTheme={profile.preferred_theme}>
  <section className="page-heading"><div><p className="eyebrow">{raw==="ar"?"حسابك":"YOUR ACCOUNT"}</p><h1>{t.profile}</h1><p className="page-subtitle">{raw==="ar"?"إدارة تفضيلات مساحة العمل الخاصة بك.":"Manage your personal workspace preferences."}</p></div></section>
  <section className="profile-panel"><div className="profile-meta">
   <div className="meta-item"><small>{raw==="ar"?"الاسم":"Display name"}</small><strong>{profile.full_name||"—"}</strong></div>
   <div className="meta-item"><small>{raw==="ar"?"البريد الإلكتروني":"Email address"}</small><strong>{user.email||"—"}</strong></div>
   <div className="meta-item"><small>{t.role}</small><strong>{profile.role==="ADMIN"?t.admin:t.moderator}</strong></div>
   <div className="meta-item"><small>{raw==="ar"?"معرّف الحساب":"Account ID"}</small><strong>{profile.id}</strong></div>
  </div><h2>{t.preferences}</h2><p>{raw==="ar"?"يتم حفظ هذه التفضيلات على حسابك وتطبيقها عند تسجيل الدخول.":"These preferences are stored with your system account and restored on your next visit."}</p>
  {query.saved==="1"&&<p className="form-alert" role="status">{t.saved}</p>}
  {query.error&&<p className="form-alert" role="alert">{raw==="ar"?"تعذر حفظ التفضيلات. حاول مرة أخرى.":"Preferences could not be saved. Please try again."}</p>}
  <form className="profile-form" action={updatePreferences}><input type="hidden" name="locale" value={raw}/><label className="form-field"><span>{t.preferredLanguage}</span><select className="input" name="preferred_locale" defaultValue={profile.preferred_locale}><option value="en">English</option><option value="ar">العربية</option></select></label><label className="form-field"><span>{t.preferredTheme}</span><select className="input" name="preferred_theme" defaultValue={profile.preferred_theme}><option value="system">{t.system}</option><option value="light">{t.light}</option><option value="dark">{t.dark}</option></select></label><button className="button" type="submit">{t.savePreferences}<span aria-hidden="true">↗</span></button></form>
  </section>
 </AppShell>;
}