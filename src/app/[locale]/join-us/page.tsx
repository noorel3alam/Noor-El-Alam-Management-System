import type {Metadata} from "next";
import {notFound} from "next/navigation";
import {isLocale} from "@/lib/i18n";
import {PublicMemberApplicationForm} from "@/components/public-member-application-form";

export const metadata:Metadata={title:"Join Our Team",robots:{index:true,follow:false}};

export default async function JoinUsPage({params}:{params:Promise<{locale:string}>}){
 const {locale}=await params;
 if(!isLocale(locale))notFound();
 const ar=locale==="ar";
 return <main dir={ar?"rtl":"ltr"} style={{minHeight:"100vh",padding:"24px 16px",background:"var(--page-bg, #f5f5f2)"}}>
  <header style={{maxWidth:860,margin:"0 auto",display:"flex",alignItems:"center",justifyContent:"space-between",padding:"12px 4px"}}>
   <div style={{display:"flex",alignItems:"center",gap:12}}><img src={(process.env.NEXT_PUBLIC_SUPABASE_URL||"").replace(/\/$/,"")+"/storage/v1/object/public/brand-assets/organization/logo"} alt="Noor El Alam" style={{width:44,height:44,objectFit:"contain"}}/><strong style={{letterSpacing:".08em"}}>NOOR EL ALAM</strong></div>
   <a className="language-switch" href={ar?"/en/join-us":"/ar/join-us"}>{ar?"EN":"العربية"}</a>
  </header>
  <PublicMemberApplicationForm locale={locale}/>
  <footer style={{maxWidth:860,margin:"0 auto",padding:"12px 4px",display:"flex",justifyContent:"space-between",color:"var(--muted)"}}>
   <span>NOOR EL ALAM</span><span>© {new Date().getFullYear()}</span>
  </footer>
 </main>;
}
