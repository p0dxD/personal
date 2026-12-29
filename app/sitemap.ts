import type { MetadataRoute } from "next";
import { getPublishedPosts } from "@/lib/posts";
import { publicOrigin } from "@/lib/public-origin";
import { entryUrl } from "@/components/PublicSite";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = publicOrigin();
  if (!origin) return [];
  const pages = ["/", "/blog", "/tutorials", "/about", "/projects"].flatMap(path =>
    ["", "?lang=es"].map(language=>({url:origin+path+language})));
  return [...pages,...(await getPublishedPosts()).map(post=>({
    url:origin+entryUrl(post),lastModified:new Date(post.updated_at)
  }))];
}
