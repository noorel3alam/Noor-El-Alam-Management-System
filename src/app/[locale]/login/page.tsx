"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isLocale, messages } from "@/lib/i18n";

export default function LoginPage() {
  const params = useParams<{ locale: string }>();
  const locale = isLocale(params.locale) ? params.locale : "en";
  const t = messages[locale];
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const supabase = createClient();
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
    if (authError) {
      setError(t.loginError);
      setBusy(false);
      return;
    }
    window.location.assign("/" + locale + "/dashboard");
  }

  return <>
    <header className="topbar">
      <Link className="brand" href={"/" + locale}>{t.appName}</Link>
      <Link href={locale === "ar" ? "/en/login" : "/ar/login"}>{locale === "ar" ? "English" : "العربية"}</Link>
    </header>
    <main className="container">
      <form className="panel" onSubmit={submit} style={{ maxWidth: 440, margin: "2rem auto" }}>
        <h1 style={{ fontSize: "1.6rem", fontWeight: 800 }}>{t.signIn}</h1>
        <p className="muted">{t.subtitle}</p>
        {error && <p role="alert" style={{ color: "#b91c1c" }}>{error}</p>}
        <label className="form-field"><span>{t.email}</span><input className="input" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} /></label>
        <label className="form-field"><span>{t.password}</span><input className="input" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /></label>
        <button className="button" type="submit" disabled={busy} style={{ width: "100%", marginTop: "1rem" }}>{busy ? "…" : t.signIn}</button>
      </form>
    </main>
  </>;
}
