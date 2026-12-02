import {isLocale,messages} from "@/lib/i18n";
import {requireUser} from "@/lib/auth";
import {signOut} from "./actions";
export default async function DashboardPage({params}:{params:Promise<{locale:string}>}) {
  const {locale:raw}=await params;if(!isLocale(raw)) return null;
  const {profile}=await requireUser(raw);const t=messages[raw];
  return <>
    <header className="topbar"><div><div className="brand">{t.appName}</div><div className="muted" style={{fontSize:".8rem"}}>{t.dashboard}</div></div>
      <form action={async()=>{"use server";await signOut(raw);}}><button className="button" type="submit">{t.signOut}</button></form>
    </header>
    <main className="container"><p className="muted">{t.welcome}</p><h1 style={{fontSize:"2rem",fontWeight:800,margin:"0 0 1.5rem"}}>{profile.full_name||profile.id}</h1>
      <section className="panel"><p className="muted">{t.role}</p><strong>{profile.role==="ADMIN"?t.admin:t.moderator}</strong></section>
      <section className="panel" style={{marginTop:"1rem"}}><h2 style={{fontSize:"1.25rem",fontWeight:750}}>{t.setupTitle}</h2><p className="muted">{t.setupBody}</p><p className="muted" style={{fontSize:".9rem"}}>{t.overview}</p></section>
    </main>
  </>;
}
