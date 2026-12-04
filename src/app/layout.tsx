import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";
export const metadata:Metadata={title:{default:"Noor El Alam — Management System",template:"%s | Noor El Alam"},description:"The management workspace for Noor El Alam.",applicationName:"Noor El Alam",icons:{icon:"/site-icon",shortcut:"/site-icon",apple:"/site-icon"}};
export default async function RootLayout({children}:{children:React.ReactNode}) {
  const requestHeaders=await headers();
  const locale=requestHeaders.get("x-locale")==="ar"?"ar":"en";
  return <html lang={locale} dir={locale==="ar"?"rtl":"ltr"} data-theme="light" suppressHydrationWarning><body>{children}</body></html>;
}
