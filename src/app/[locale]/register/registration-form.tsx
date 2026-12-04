"use client";

import Link from "next/link";
import {useState,type FormEvent} from "react";
import {useRouter} from "next/navigation";
import {createClient} from "@/lib/supabase/client";

type Locale="en"|"ar";
export function MemberRegistrationForm({locale}:{locale:Locale}) {
  const ar=locale==="ar";
  const router=useRouter();
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();setBusy(true);setError("");setNotice("");
    const form=new FormData(event.currentTarget);
    const firstName=String(form.get("first_name")||"").trim();
    const middleName=String(form.get("middle_name")||"").trim();
    const lastName=String(form.get("last_name")||"").trim();
    const preferredName=String(form.get("preferred_name")||"").trim();
    const dateOfBirth=String(form.get("date_of_birth")||"");
    const nationalId=String(form.get("national_id")||"").trim();
    const phoneNumber=String(form.get("phone_number")||"").trim();
    const email=String(form.get("email")||"").trim().toLowerCase();
    const password=String(form.get("password")||"");
    try {
      const supabase=createClient();
      const {data:existing}=await supabase.auth.getSession();
      if(existing.session) {
        setError(ar?"سجّل الخروج من الحساب الحالي أولاً.":"Please sign out of the current account before registering.");
        setBusy(false);return;
      }
      const {data,error:signUpError}=await supabase.auth.signUp({
        email,password,
        options:{emailRedirectTo:window.location.origin+"/"+locale+"/member",data:{
          registration_type:"member",display_name:[firstName,lastName].filter(Boolean).join(" "),
          first_name:firstName,middle_name:middleName,last_name:lastName,preferred_name:preferredName,
          date_of_birth:dateOfBirth,national_id:nationalId,phone_number:phoneNumber
        }}
      });
      if(signUpError) {
        setError(signUpError.message.toLowerCase().includes("already registered")
          ?(ar?"هذا البريد الإلكتروني مسجل بالفعل.":"This email address is already registered.")
          :(ar?"تعذر إرسال طلب التسجيل. تحقق من البيانات وحاول مرة أخرى.":"Could not submit your application. Check the details and try again."));
        setBusy(false);return;
      }
      if(data.session) {
        router.replace("/"+locale+"/member");router.refresh();return;
      }
      setNotice(ar
        ?"تم إنشاء حسابك واستلام طلب العضوية. افتح رسالة التحقق التي أرسلناها إلى بريدك الإلكتروني، ثم سجّل الدخول لمتابعة حالة الطلب."
        :"Your account and membership application have been created. Verify your email using the link we sent, then sign in to check your application status.");
    } catch(cause) {
      console.error("Member registration failed.",cause);
      setError(ar?"خدمة التسجيل غير متاحة مؤقتاً. حاول لاحقاً.":"Registration is temporarily unavailable. Please try again later.");
    }
    setBusy(false);
  }
  return <main className="auth-page">
    <section className="auth-story">
      <Link href={"/"+locale} className="brand-lockup auth-brand"><span className="brand-mark" aria-hidden="true">ن</span><span className="brand-copy"><strong>{ar?"نور العالم":"NOOR EL ALAM"}</strong><small>{ar?"نظام الإدارة":"Management System"}</small></span></Link>
      <div className="auth-story-content"><p className="eyebrow">{ar?"طلب عضوية جديد":"NEW MEMBERSHIP APPLICATION"}</p><h1>{ar?"ابدأ رحلتك مع نور العالم.":"Join the Noor El Alam team."}</h1><p>{ar?"املأ بياناتك بدقة. سيراجع فريق الإدارة طلبك قبل تفعيل العضوية.":"Complete your details. Our team will review your application before activating your membership."}</p></div>
      <div className="auth-story-foot"><span>EST. NOOR EL ALAM</span><span>01 / 01</span></div>
    </section>
    <section className="auth-form-side">
      <div className="auth-form-top"><span>{ar?"تسجيل عضو":"MEMBER REGISTRATION"}</span><Link href={ar?"/en/register":"/ar/register"}>{ar?"English":"العربية"}</Link></div>
      <form className="auth-card" onSubmit={submit}>
        <div className="auth-symbol" aria-hidden="true">ن</div><p className="eyebrow">{ar?"بيانات العضوية":"MEMBER DETAILS"}</p>
        <h2>{ar?"إنشاء حساب وطلب عضوية":"Create your account"}</h2>
        <p className="auth-intro">{ar?"ستُحفظ البيانات في قاعدة البيانات مباشرة بحالة قيد المراجعة.":"Your details are saved directly to the database as a pending application."}</p>
        {error&&<p className="form-alert" role="alert">{error}</p>}
        {notice&&<p className="success-banner" role="status">{notice}</p>}
        <div className="form-grid">
          <label className="form-field"><span>{ar?"الاسم الأول *":"First name *"}</span><input className="input" name="first_name" autoComplete="given-name" required maxLength={100}/></label>
          <label className="form-field"><span>{ar?"الاسم الأوسط":"Middle name"}</span><input className="input" name="middle_name" autoComplete="additional-name" maxLength={100}/></label>
          <label className="form-field"><span>{ar?"اسم العائلة *":"Last name *"}</span><input className="input" name="last_name" autoComplete="family-name" required maxLength={100}/></label>
          <label className="form-field"><span>{ar?"الاسم المفضل":"Preferred name"}</span><input className="input" name="preferred_name" maxLength={100}/></label>
          <label className="form-field"><span>{ar?"تاريخ الميلاد":"Date of birth"}</span><input className="input" name="date_of_birth" type="date" max={new Date().toISOString().slice(0,10)}/></label>
          <label className="form-field"><span>{ar?"الرقم القومي":"National ID"}</span><input className="input" name="national_id" inputMode="numeric" maxLength={40}/></label>
          <label className="form-field"><span>{ar?"رقم الهاتف":"Phone number"}</span><input className="input" name="phone_number" type="tel" autoComplete="tel" maxLength={40}/></label>
          <label className="form-field"><span>{ar?"البريد الإلكتروني *":"Email address *"}</span><input className="input" name="email" type="email" autoComplete="email" required maxLength={254}/></label>
          <label className="form-field form-field-wide"><span>{ar?"كلمة المرور *":"Password *"}</span><input className="input" name="password" type="password" autoComplete="new-password" required minLength={8}/><small className="muted">{ar?"8 أحرف على الأقل.":"At least 8 characters."}</small></label>
        </div>
        <button className="button auth-submit" type="submit" disabled={busy}>{busy?(ar?"جارٍ إرسال الطلب…":"Submitting…"):(ar?"إرسال طلب العضوية":"Submit application")}<span aria-hidden="true">↗</span></button>
        <p className="auth-footnote">{ar?"إرسال الطلب لا يعني قبول العضوية تلقائياً. لن تتمكن من الوصول إلى مساحة الإدارة قبل اعتماد الطلب.":"Submitting does not automatically approve membership. You will not access the management workspace until your application is approved."}</p>
        <p className="auth-footnote">{ar?"لديك حساب بالفعل؟ ":"Already have an account? "}<Link href={"/"+locale+"/login"}>{ar?"تسجيل الدخول":"Sign in"}</Link></p>
      </form>
      <p className="auth-copyright">© {new Date().getFullYear()} NOOR EL ALAM</p>
    </section>
  </main>;
}
