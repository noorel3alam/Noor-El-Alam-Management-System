import type {ReactNode} from "react";
import {AppShell} from "@/components/app-shell";
import {isLocale} from "@/lib/i18n";
import {requireUser} from "@/lib/auth";
import {notFound} from "next/navigation";
export default async function WorkspaceLayout({children,params}:{children:ReactNode;params:Promise<{locale:string}>}) {
 const {locale:raw}=await params;if(!isLocale(raw))notFound();
 const {supabase,user,profile}=await requireUser(raw);
 const {data:branding}=await supabase.from("organization_settings").select("logo_url").eq("id",true).maybeSingle();
 return <AppShell locale={raw} name={profile.full_name||user.email||(raw==="ar"?"مستخدم النظام":"System user")} role={profile.role} preferredTheme={profile.preferred_theme} logoUrl={branding?.logo_url||null}>{children}</AppShell>;
}