import {isLocale} from "@/lib/i18n";
import {notFound,redirect} from "next/navigation";

export default async function RegisterPage({params}:{params:Promise<{locale:string}>}) {
  const {locale}=await params;
  if(!isLocale(locale))notFound();
  redirect("/"+locale+"/join-us");
}
