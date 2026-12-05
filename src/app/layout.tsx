import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";
export const metadata:Metadata={title:{default:"Noor El Alam — Management System",template:"%s | Noor El Alam"},description:"The management workspace for Noor El Alam.",applicationName:"Noor El Alam",icons:{icon:"/site-icon",shortcut:"/site-icon",apple:"/site-icon"}};
export default async function RootLayout({children}:{children:React.ReactNode}) {
  const requestHeaders=await headers();
  const locale=requestHeaders.get("x-locale")==="ar"?"ar":"en";
  const storageBase=(process.env.NEXT_PUBLIC_SUPABASE_URL||"").replace(/\/$/,"");
  const logoUrl=storageBase?storageBase+"/storage/v1/object/public/brand-assets/organization/logo":null;
  return <html lang={locale} dir={locale==="ar"?"rtl":"ltr"} data-theme="light" data-has-organization-logo={logoUrl?"true":undefined} style={logoUrl?({"--organization-logo":'url("'+logoUrl+'")'} as import("react").CSSProperties):undefined} suppressHydrationWarning><body>{children}</body></html>;
}
