import sharp from "sharp";
import path from "node:path";
import { getPublishedPostBySlug } from "@/lib/posts";
import { isTutorial } from "@/components/PublicSite";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, {params}: {params:Promise<{slug:string}>}) {
  const post = await getPublishedPostBySlug((await params).slug);
  if (!post) return new Response(null, {status:404, headers:{"Cache-Control":"no-store"}});
  const input = post.cover?.startsWith("data:image/webp;base64,")
    ? Buffer.from(post.cover.split(",")[1], "base64")
    : path.join(process.cwd(), "public", isTutorial(post) ? "tutorial.webp" : "bitacora.webp");
  const image = await sharp(input).resize(1200,630,{fit:"contain",background:"#fff8eb"}).jpeg({quality:86}).toBuffer();
  return new Response(new Uint8Array(image), {headers:{"Content-Type":"image/jpeg","Cache-Control":"no-store"}});
}
