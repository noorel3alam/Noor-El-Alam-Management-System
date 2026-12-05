import {redirect} from "next/navigation";
export default async function LegacyTeamsRoute({params}:{params:Promise<{locale:string}>}){const {locale}=await params;redirect("/"+locale+"/departments");}
