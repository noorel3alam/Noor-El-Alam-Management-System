import Link from "next/link";
import {isLocale,messages} from "@/lib/i18n";
export default async function LandingPage({params}:{params:Promise<{locale:string}>}) {
 const {locale:raw}=await params;if(!isLocale(raw))return null;const t=messages[raw];
 return <main className="auth-page">
  <section className="auth-story"><div className="brand-lockup auth-brand"><span className="brand-mark" aria-hidden="true">ن</span><span className="brand-copy"><strong>{raw==="ar"?"نور العالم":"NOOR EL ALAM"}</strong><small>{t.subtitle}</small></span></div>
   <div className="auth-story-content"><p className="eyebrow">{raw==="ar"?"مساحة فريق نور العالم":"THE NOOR EL ALAM WORKSPACE"}</p><h1>{raw==="ar"?"كل فريق يستحق مساحة تلهمه.":"A place for the people behind the performance."}</h1><p>{raw==="ar"?"مساحة عمل موحدة وآمنة لتنظيم العمل ودعم الفريق.":"A considered, secure workspace built to bring the team and its work together."}</p><Link className="button" href={"/"+raw+"/login"}>{t.signIn}<span aria-hidden="true">↗</span></Link></div>
   <div className="auth-story-foot"><span>EST. NOOR EL ALAM</span><span>01 / 01</span></div><span className="auth-decoration" aria-hidden="true">✳</span>
  </section>
  <section className="auth-form-side"><div className="auth-form-top"><span>{raw==="ar"?"مساحة عمل الفريق":"TEAM WORKSPACE"}</span><Link href={raw==="ar"?"/en":"/ar"}>{raw==="ar"?"English":"العربية"}</Link></div><div className="auth-card"><div className="auth-symbol" aria-hidden="true">ن</div><p className="eyebrow">{raw==="ar"?"نور العالم · نظام الإدارة":"NOOR EL ALAM · MANAGEMENT SYSTEM"}</p><h2>{raw==="ar"?"مرحباً بك":"Welcome to the workspace"}</h2><p className="auth-intro">{t.overview}</p><Link className="button auth-submit" href={"/"+raw+"/login"}>{t.signIn}<span aria-hidden="true">↗</span></Link><p className="auth-footnote">{raw==="ar"?"عضو جديد؟ ":"New member? "}<Link href={"/"+raw+"/register"}>{raw==="ar"?"قدّم طلب عضوية":"Apply for membership"}</Link></p></div><p className="auth-copyright">© {new Date().getFullYear()} NOOR EL ALAM</p></section>
 </main>;
}