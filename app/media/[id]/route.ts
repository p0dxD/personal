import {isAuthenticated} from "@/lib/auth";
import {query} from "@/lib/db";
import {appearsInArticle,mediaId} from "@/lib/media";

export async function GET(_:Request,{params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
  const missing=()=>new Response(null,{status:404,headers});
  if(!mediaId.test(id) || (!await isAuthenticated() && !await appearsInArticle(id)))return missing();
  const {rows}=await query<{photo:Buffer}>("SELECT photo FROM post_media WHERE id=$1",[id]);
  if(!rows.length)return missing();
  return new Response(new Uint8Array(rows[0].photo),{headers:{...headers,"Content-Type":"image/webp"}});
}
