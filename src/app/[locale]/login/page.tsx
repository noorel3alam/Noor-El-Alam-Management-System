"use client";
import {useState,type FormEvent} from "react";
import Link from "next/link";
import {useParams,useRouter,useSearchParams} from "next/navigation";
import {createClient} from "@/lib/supabase/client";
import {isLocale,messages} from "@/lib/i18n";
export default function LoginPage() {
 const params=useParams<{locale:string}>();const router=useRouter();const searchParams=useSearchParams();const locale=isLocale(params.locale)?params.locale:"en";const t=messages[locale];
 const redirectError=searchParams.get("error");
 const redirectMessage=redirectError==="profile"?t.profileError:redirectError==="configuration"?t.configurationError:redirectError==="inactive"?t.inactiveError:"";
 const [email,setEmail]=useState("");const [password,setPassword]=useState("");const [error,setError]=useState("");const [busy,setBusy]=useState(false);
 async function submit(event:FormEvent<HTMLFormElement>) {
  event.preventDefault();setBusy(true);setError("");
  try {
   const supabase=createClient();
   const {error:authError}=await supabase.auth.signInWithPassword({email:email.trim(),password});
   if(authError){setError(t.loginError);setBusy(false);return;}
   router.replace("/"+locale+"/dashboard");router.refresh();
  } catch(cause) {console.error("Sign-in could not be completed.",cause);setError(t.configurationError);setBusy(false);}
 }
 return <main className="auth-page">
  <section className="auth-story">
   <Link href={"/"+locale} className="brand-lockup auth-brand"><span className="brand-mark" aria-hidden="true">ن</span><span className="brand-copy"><strong>{locale==="ar"?"نور العالم":"NOOR EL ALAM"}</strong><small>{t.subtitle}</small></span></Link>
   <div className="auth-story-content"><p className="eyebrow">{locale==="ar"?"مساحة فريق نور العالم":"THE NOOR EL ALAM WORKSPACE"}</p><h1>{locale==="ar"?"إدارة العمل. وإلهام ما يأتي بعده.":"Bring the work together."}</h1><p>{locale==="ar"?"مساحة عمل آمنة ومنظمة لفريق نور العالم.":"A thoughtful, secure workspace for the people who bring every production to life."}</p></div>
   <div className="auth-story-foot"><span>EST. NOOR EL ALAM</span><span>01 / 01</span></div><span className="auth-decoration" aria-hidden="true">✳</span>
  </section>
  <section className="auth-form-side"><div className="auth-form-top"><span>{locale==="ar"?"مرحباً بعودتك":"WELCOME BACK"}</span><Link href={locale==="ar"?"/en/login":"/ar/login"}>{locale==="ar"?"English":"العربية"}</Link></div>
   <form className="auth-card" onSubmit={submit}><div className="auth-symbol" aria-hidden="true">ن</div><p className="eyebrow">{locale==="ar"?"تسجيل دخول آمن":"SECURE SIGN IN"}</p><h2>{t.signIn}</h2><p className="auth-intro">{locale==="ar"?"أدخل بيانات حساب النظام للمتابعة.":"Use your system account credentials to continue."}</p>
    {(error||redirectMessage)&&<p className="form-alert" role="alert">{error||redirectMessage}</p>}
    <label className="form-field"><span>{t.email}</span><input className="input" type="email" autoComplete="username" inputMode="email" required value={email} onChange={event=>setEmail(event.target.value)} placeholder="name@example.com"/></label>
    <label className="form-field"><span>{t.password}</span><input className="input" type="password" autoComplete="current-password" required value={password} onChange={event=>setPassword(event.target.value)}/></label>
    <div className="auth-form-top"><Link href={"/"+locale+"/forgot-password"}>{locale==="ar"?"نسيت كلمة المرور؟":"Forgot password?"}</Link></div>
    <button className="button auth-submit" type="submit" disabled={busy}>{busy?t.signingIn:t.signIn}<span aria-hidden="true">↗</span></button>
    <p className="auth-footnote">{locale==="ar"?"الوصول متاح لحسابات النظام التي ينشئها المسؤول فقط.":"Access is limited to system accounts provisioned by an administrator."}</p>
   </form><p className="auth-copyright">© {new Date().getFullYear()} NOOR EL ALAM</p>
  </section>
 </main>;
}