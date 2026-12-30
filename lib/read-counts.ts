import "server-only";
import {query} from "./db";

let ready:Promise<void>|undefined;
async function prepare(){
  ready ??= query(`DO $$ BEGIN
    PERFORM pg_advisory_xact_lock(hashtext('podoi-reads'));
    CREATE TABLE IF NOT EXISTS post_reads(
      post_id integer PRIMARY KEY REFERENCES posts(id) ON DELETE CASCADE,
      opens bigint NOT NULL DEFAULT 0);
    END $$;`).then(()=>{}).catch(error=>{ready=undefined;throw error;});
  await ready;
}

export async function recordOpen(id:number){
  try{
    await prepare();
    await query(`INSERT INTO post_reads(post_id,opens)
      SELECT id,1 FROM posts WHERE id=$1 AND published
      ON CONFLICT(post_id) DO UPDATE SET opens=post_reads.opens+1`,[id]);
  }catch{console.warn("Article counter unavailable");}
}

export async function topArticles(){
  try{
    await prepare();
    return (await query<{id:number;title:string;language:string;opens:string;total:string}>(`
      SELECT id,title,language,opens,sum(opens) OVER () AS total FROM post_reads JOIN posts ON posts.id=post_id
      WHERE published ORDER BY opens DESC,id DESC LIMIT 10`)).rows;
  }catch{return null;}
}
