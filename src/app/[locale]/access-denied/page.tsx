import Link from "next/link";
import {isLocale,messages} from "@/lib/i18n";
export default async function AccessDeniedPage({params}:{params:Promise<{locale:string}>}) {
 const {locale:raw}=await params;if(!isLocale(raw))return null;const t=messages[raw];
 return <main className="container"><section className="panel" style={{maxWidth:560,margin:"8vh auto"}}><p className="eyebrow">403 · NO ACCESS</p><h1>{t.accessDenied}</h1><p className="muted">{t.accessDeniedBody}</p><Link className="button" href={"/"+raw+"/login"}>{t.signIn}</Link></section></main>;
}