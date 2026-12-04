import {isLocale} from "@/lib/i18n";
import {requireUser} from "@/lib/auth";
import {saveOrganizationLogo} from "../actions";
export default async function SettingsPage({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<{saved?:string;error?:string}>}){
 const {locale}=await params;if(!isLocale(locale))return null;const ar=locale==="ar",query=await searchParams;
 const {supabase,profile}=await requireUser(locale);
 const {data}=await supabase.from("organization_settings").select("logo_url,updated_at").eq("id",true).maybeSingle();
 const errors:Record<string,string>=ar?{permission:"هذه الإعدادات متاحة لمدير النظام فقط.",file:"اختر صورة PNG أو JPG أو WebP أو SVG أو ICO بحجم أقل من 5 ميجابايت.",upload:"فشل رفع الشعار. حاول مرة أخرى.",save:"تم رفع الصورة ولكن تعذر حفظ الإعداد."}:{permission:"Only an administrator can change organization branding.",file:"Choose a PNG, JPG, WebP, SVG or ICO image smaller than 5 MB.",upload:"Logo upload failed. Please try again.",save:"The image uploaded but the setting could not be saved."};
 return <><section className="page-heading"><div><p className="eyebrow">{ar?"إدارة النظام":"ADMINISTRATION"}</p><h1>{ar?"إعدادات المؤسسة":"Organization settings"}</h1><p className="page-subtitle">{ar?"إدارة شعار نور العالم الذي يظهر داخل النظام وفي أيقونة تبويب المتصفح.":"Manage the Noor El Alam logo used across the workspace and the browser tab icon."}</p></div></section>
 <section className="profile-panel branding-panel"><h2>{ar?"شعار المؤسسة":"Organization logo"}</h2><p>{ar?"سيتم استخدام الصورة نفسها في القائمة الرئيسية وأيقونة تبويب المتصفح.":"The same image will appear in the workspace navigation and the browser tab icon."}</p>
 {query.saved==="1"&&<p className="success-banner" role="status">{ar?"تم تحديث الشعار بنجاح.":"Logo updated successfully."}</p>}
 {query.error&&<p className="form-alert" role="alert">{errors[query.error]|| (ar?"تعذر تحديث الشعار.":"Could not update the logo.")}</p>}
 <div className="logo-preview">{data?.logo_url?<img src={data.logo_url} alt="Current organization logo"/>:<div className="brand-mark brand-mark-preview">ن</div>}<div><strong>{ar?"الشعار الحالي":"Current logo"}</strong><small>{data?.updated_at?new Date(data.updated_at).toLocaleString(locale==="ar"?"ar-EG":"en-US"):(ar?"لم يتم رفع شعار بعد":"No custom logo uploaded yet")}</small></div></div>
 {profile.role==="ADMIN"?<form action={saveOrganizationLogo} className="profile-form logo-form" encType="multipart/form-data"><input type="hidden" name="locale" value={locale}/><label className="form-field"><span>{ar?"رفع شعار جديد":"Upload a new logo"}</span><input className="input" type="file" name="logo" accept="image/png,image/jpeg,image/webp,image/svg+xml,image/x-icon,image/vnd.microsoft.icon" required/><small className="muted">{ar?"الحد الأقصى 5 ميجابايت. يفضل صورة مربعة بخلفية شفافة.":"Maximum 5 MB. A square image with a transparent background works best."}</small></label><button className="button" type="submit">{ar?"حفظ الشعار":"Save logo"} ↗</button></form>:<p className="muted">{ar?"تواصل مع مدير النظام لتغيير الشعار.":"Contact an administrator to change the logo."}</p>}
 </section></>;
}
