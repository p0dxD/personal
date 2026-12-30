import "server-only";
import {query} from "./db";
import {unified} from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import type {Nodes} from "mdast";

export const mediaId=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
let ready:Promise<void>|undefined;
export async function prepareMedia(){
  ready ??= query(`DO $$ BEGIN
    PERFORM pg_advisory_xact_lock(hashtext('podoi-media'));
    CREATE TABLE IF NOT EXISTS post_media(
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), description text NOT NULL,
      photo bytea NOT NULL, added timestamptz NOT NULL DEFAULT now());
    END $$;`).then(()=>{}).catch(error=>{ready=undefined;throw error;});
  await ready;
}

// A URL mentioned in a code sample or a private draft grants no access.
export async function appearsInArticle(id:string){
  const path="/media/"+id;
  const {rows}=await query<{content:string}>(
    "SELECT content FROM posts WHERE published AND strpos(content,$1)>0",[path]);
  const parser=unified().use(remarkParse).use(remarkGfm);
  function uses(node:Nodes):boolean {
    return node.type==="image" ? node.url===path : "children" in node && node.children.some(uses);
  }
  return rows.some(row=>uses(parser.parse(row.content)));
}
