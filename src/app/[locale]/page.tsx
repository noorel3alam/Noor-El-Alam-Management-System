import Link from "next/link";
import {isLocale,messages} from "@/lib/i18n";
export default async function LandingPage({params}:{params:Promise<{locale:string}>}) {
  const {locale:raw}=await params;
  if(!isLocale(raw)) return null;
  const t=messages[raw];
  return <>
    <header className="topbar"><div><div className="brand">{t.appName}</div><div className="muted" style={{fontSize:".8rem"}}>{t.subtitle}</div></div>
      <div style={{display:"flex",gap:"1rem",alignItems:"center"}}><Link href={raw==="ar"?"/en":"/ar"}>{raw==="ar"?"English":"العربية"}</Link><Link className="button" href={"/"+raw+"/login"}>{t.signIn}</Link></div>
    </header>
    <main className="container"><section className="panel" style={{maxWidth:720,margin:"3rem auto",textAlign:"center",padding:"3rem 2rem"}}>
      <p className="muted">{t.subtitle}</p><h1 style={{fontSize:"clamp(2rem,5vw,3.5rem)",margin:"1rem 0",color:"#1e3a8a"}}>{t.appName}</h1>
      <p className="muted">{t.overview}</p><Link className="button" href={"/"+raw+"/login"} style={{marginTop:"1.5rem"}}>{t.signIn}</Link>
    </section></main>
  </>;
}
