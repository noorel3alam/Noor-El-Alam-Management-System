import {NextResponse,type NextRequest} from "next/server";
import {createServerClient} from "@supabase/ssr";
import {getSupabaseEnv} from "@/lib/env";

export async function POST(request:NextRequest) {
  const locale=request.nextUrl.pathname.split("/")[1]==="ar"?"ar":"en";
  const env=getSupabaseEnv();
  const response=NextResponse.redirect(new URL("/"+locale+"/login",request.url),303);
  const supabase=createServerClient(env.NEXT_PUBLIC_SUPABASE_URL,env.NEXT_PUBLIC_SUPABASE_ANON_KEY,{
    cookies:{
      getAll:()=>request.cookies.getAll(),
      setAll:(cookiesToSet:{name:string;value:string;options:Parameters<typeof response.cookies.set>[2]}[])=>cookiesToSet.forEach(({name,value,options})=>response.cookies.set(name,value,options))
    }
  });
  await supabase.auth.signOut();
  return response;
}
