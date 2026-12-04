import {isLocale} from "@/lib/i18n";
import {notFound} from "next/navigation";
import {MemberRegistrationForm} from "./registration-form";

export default async function RegisterPage({params}:{params:Promise<{locale:string}>}) {
  const {locale:raw}=await params;
  if(!isLocale(raw))notFound();
  return <MemberRegistrationForm locale={raw}/>;
}
