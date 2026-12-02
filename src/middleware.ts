import { type NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
const locales = ["en","ar"] as const;
export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const hasLocale = locales.some((locale) => pathname === "/" + locale || pathname.startsWith("/" + locale + "/"));
  if (!hasLocale) {
    const url = request.nextUrl.clone();
    url.pathname = "/en" + (pathname === "/" ? "" : pathname);
    return NextResponse.redirect(url);
  }
  return updateSession(request);
}
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"] };
