import type {ReactNode} from "react";
import {notFound} from "next/navigation";
import {isLocale} from "@/lib/i18n";
import "../globals.css";
export default async function LocaleLayout({children,params}:{children:ReactNode;params:Promise<{locale:string}>}) {
  const {locale}=await params;
  if(!isLocale(locale)) notFound();
  return <div lang={locale} dir={locale==="ar"?"rtl":"ltr"} className="page-shell">{children}</div>;
}
