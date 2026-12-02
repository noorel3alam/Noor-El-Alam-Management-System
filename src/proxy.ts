import { NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

const locales = ["en", "ar"] as const;

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const locale = locales.find(
    (value) => pathname === "/" + value || pathname.startsWith("/" + value + "/"),
  );

  if (!locale) {
    const url = request.nextUrl.clone();
    url.pathname = "/en" + (pathname === "/" ? "" : pathname);
    return NextResponse.redirect(url);
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-locale", locale);
  const localizedRequest = new NextRequest(request, { headers: requestHeaders });

  try {
    return await updateSession(localizedRequest);
  } catch (error) {
    // Public routes stay renderable during an auth-provider outage. Protected
    // pages independently verify identity and fail closed.
    console.error("Supabase proxy session refresh failed.", error);
    return NextResponse.next({ request: { headers: requestHeaders } });
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js)$).*)"],
};
