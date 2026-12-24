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
  return {
    title: `${post.title} — Jose R.`,
    description: post.excerpt,
  };
}

export default async function BlogPostPage({
  params,
  searchParams,
}: { params: Promise<Params> } & Options) {
  const { slug } = await params;
  const post: Entry | null = await getPublishedPostBySlug(slug);
  if (!post) notFound();
  const lang = (await searchParams).lang;
  const es = lang ? lang === "es" : post.language === "es";
  const tutorial = isTutorial(post),
    section = tutorial ? "/tutorials" : "/blog";
  const translations: Entry[] = post.translation_group
    ? await getPublishedPosts()
    : [];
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
      <article className="reading">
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
          <h1>{post.title}</h1>
          <small>
            {new Date(post.created_at).toLocaleDateString(
              es ? "es-MX" : "en-US",
              { dateStyle: "long", timeZone: "UTC" },
            )}
          </small>
          <div className="facts">
            {post.tags.map((tag) => (
              <b key={tag}>{tag}</b>
            ))}
          </div>
          <div className="post-content">
            <MarkdownRenderer content={post.content} />
          </div>
        </div>
      </article>
    </Site>
  );
}
