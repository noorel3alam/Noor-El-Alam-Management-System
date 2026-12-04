import {createClient} from "@/lib/supabase/server";
export const dynamic="force-dynamic";
export async function GET(){
 try{
  const supabase=await createClient();
  const {data}=await supabase.from("organization_settings").select("logo_url").eq("id",true).maybeSingle();
  if(data?.logo_url){
   const image=await fetch(data.logo_url,{cache:"no-store"});
   if(image.ok){const type=image.headers.get("content-type")||"image/png";return new Response(await image.arrayBuffer(),{headers:{"Content-Type":type,"Cache-Control":"no-store, max-age=0","X-Content-Type-Options":"nosniff"}});}
  }
 }catch(error){console.error("Could not load the organization favicon.",error);}
 const fallback='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#171b1b"/><text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" font-size="42" fill="#d4b47b">ن</text></svg>';
 return new Response(fallback,{headers:{"Content-Type":"image/svg+xml","Cache-Control":"no-store, max-age=0"}});
}
