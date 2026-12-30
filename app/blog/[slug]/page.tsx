import {after} from "next/server";
import {headers} from "next/headers";
import {recordOpen} from "@/lib/read-counts";
import { publicOrigin } from "@/lib/public-origin";
import Image from "next/image";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import { toString } from "mdast-util-to-string";
import ArticleIndex from "@/components/ArticleIndex";
import {
  Site,
  entryUrl,
  isTutorial,
  url,
  type Entry,
  type Options,
} from "@/components/PublicSite";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getPublishedPosts, getPublishedPostBySlug } from "@/lib/posts";
import MarkdownRenderer from "@/components/MarkdownRenderer";

import { Fraunces, Source_Sans_3 } from "next/font/google";

const display = Fraunces({ subsets: ["latin"], weight: "600", variable: "--article-display" });
const body = Source_Sans_3({ subsets: ["latin"], variable: "--article-body" });

export const dynamic = "force-dynamic";

type Params = { slug: string };

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedPostBySlug(slug);
  if (!post) return {};
  const title = post.title + " — Jose R.";
  const description = post.excerpt.trim() || toString(unified().use(remarkParse).parse(post.content))
    .replace(/\s+/g, " ").trim().slice(0,160);
  const origin = publicOrigin();
  if (!origin) return {title, description};
  const canonical = origin + entryUrl(post);
  const related = post.translation_group
    ? (await getPublishedPosts()).filter(p => p.translation_group === post.translation_group)
    : [post];
  const languages = Object.fromEntries(related.map(p => [p.language ?? "en", origin + entryUrl(p)]));
  const image = origin + "/blog/" + encodeURIComponent(slug) + "/portada?v=" + new Date(post.updated_at).getTime();
  return {
    title, description,
    alternates: {canonical, languages},
    openGraph: {
      type:"article", siteName:"Podoi", title:post.title, description, url:canonical,
      locale:post.language==="es"?"es_MX":"en_US",
      publishedTime:new Date(post.created_at).toISOString(),
      modifiedTime:new Date(post.updated_at).toISOString(),
      tags:post.tags, images:[{url:image,width:1200,height:630,alt:post.title}],
    },
    twitter:{card:"summary_large_image",title:post.title,description,images:[image]},
  };
}

export default async function BlogPostPage({
  params,
  searchParams,
}: { params: Promise<Params> } & Options) {
  const { slug } = await params;
  const post: Entry | null = await getPublishedPostBySlug(slug);
  if (!post) notFound();
  const requestHeaders=await headers();
  if(!requestHeaders.has("next-router-prefetch") && !requestHeaders.has("next-router-segment-prefetch")
    && !/prefetch/i.test([requestHeaders.get("purpose"),requestHeaders.get("sec-purpose")].join(" "))
    && requestHeaders.get("dnt")!=="1" && requestHeaders.get("sec-gpc")!=="1") {
    after(()=>recordOpen(post.id));
  }
  const minutes = Math.max(1, Math.ceil(post.content.trim().split(/\s+/).length / 220));
  const lang = (await searchParams).lang;
  const es = lang ? lang === "es" : post.language === "es";
  const tutorial = isTutorial(post),
    section = tutorial ? "/tutorials" : "/blog";
  const translations = await getPublishedPosts();
  const siblings = translations.filter(item => isTutorial(item) === tutorial && (item.language ?? "en") === (post.language ?? "en"));
  const position = siblings.findIndex(item => item.id === post.id);
  const topics=new Set(post.tags.map(tag=>tag.trim().toLowerCase()).filter(Boolean));
  const related=translations
    .filter(item=>item.id!==post.id && (item.language??"en")===(post.language??"en"))
    .map(item=>({item,score:new Set(item.tags.map(tag=>tag.trim().toLowerCase()).filter(tag=>topics.has(tag))).size}))
    .filter(({score})=>score>0)
    .sort((a,b)=>b.score-a.score)
    .slice(0,3);
  const previous = position >= 0 ? siblings[position + 1] : undefined;
  const next = position > 0 ? siblings[position - 1] : undefined;
  const blocks = unified().use(remarkParse).use(remarkGfm).parse(post.content).children;
  const headings = blocks.flatMap((block,i) => block.type === "heading" && block.depth <= 2 &&
    !(i === 0 && block.depth === 1 && toString(block).trim() === post.title.trim()) ? [toString(block)] : []);
  const other = translations.find(
    (p) =>
      p.translation_group === post.translation_group &&
      p.language === (es ? "en" : "es"),
  );
  return (
    <Site
      path={"/blog/" + encodeURIComponent(slug)}
      active={section}
      es={es}
      alternate={other && entryUrl(other)}
    >
      <article className={`reading ${display.variable} ${body.variable}`}>
        <Link href={url(section, es)}>
          ←{" "}
          {tutorial
            ? es
              ? "Tutoriales"
              : "Tutorials"
            : es
              ? "Bitácora"
              : "Build notes"}
        </Link>
        {!other && (post.language ?? "en") !== (es ? "es" : "en") && (
          <p>
            {es
              ? "Este artículo solo está disponible en inglés."
              : "This article is only available in Spanish."}
          </p>
        )}
        <div lang={post.language ?? "en"}>
          <header className="story-hero">
            <div>
              <div className="story-tags">{(post.tags.length ? post.tags : [tutorial ? "Tutorial" : (es ? "Bitácora" : "Build notes")]).map(tag => <b key={tag}>{tag}</b>)}</div>
              <h1>{post.title}</h1>
          <small>
            {new Date(post.created_at).toLocaleDateString(
              es ? "es-MX" : "en-US",
              { dateStyle: "long", timeZone: "UTC" },
            )}
            {" · "}{minutes} {es ? "min de lectura" : "min read"}
          </small>
            </div>
            <Image unoptimized loading="eager" src={post.cover || (tutorial ? "/tutorial.webp" : "/bitacora.webp")} alt="" width={1152} height={768} />
          </header>
          <div className={headings.length >= 2 ? "story-columns" : "story-single"}>
            {headings.length >= 2 && <ArticleIndex headings={headings} es={es} />}
            <div className="post-content">
              <MarkdownRenderer content={post.content} articleTitle={post.title} />
            </div>
          </div>
        </div>
        {related.length>0 && <aside className="related-stories" aria-labelledby="related-title">
          <h2 id="related-title">{es?"También le puede interesar":"Related reading"}</h2>
          {related.map(({item})=><Link key={item.id} href={entryUrl(item)}>
            <small>{isTutorial(item)?"Tutorial":es?"Bitácora":"Build notes"}</small>
            <strong>{item.title}</strong>
          </Link>)}
        </aside>}
        {(previous || next) && <div className="story-neighbors">
          {previous && <Link rel="prev" href={entryUrl(previous)}>← {es ? "Artículo anterior" : "Previous article"}<span>{previous.title}</span></Link>}
          {next && <Link rel="next" href={entryUrl(next)}>{es ? "Siguiente artículo" : "Next article"} →<span>{next.title}</span></Link>}
        </div>}
      </article>
    </Site>
  );
}
