import Link from "next/link";
import type { Post } from "@/lib/posts";
import "./public-site.css";

export type Options = { searchParams: Promise<{ lang?: string }> };
export type Entry = Post & {
  language?: string;
  section?: string;
  translation_group?: string;
};
export const url = (path: string, es: boolean) => path + (es ? "?lang=es" : "");
export const entryUrl = (post: Entry) =>
  url("/blog/" + encodeURIComponent(post.slug), post.language === "es");
export const isTutorial = (post: Entry) =>
  post.section === "tutorial" ||
  (!post.section && post.tags.includes("tutorial"));
const routes = [
  ["/", "Inicio", "Home"],
  ["/projects", "Proyectos", "Projects"],
  ["/blog", "Bitácora", "Build notes"],
  ["/tutorials", "Tutoriales", "Tutorials"],
  ["/about", "Sobre mí", "About me"],
];
export function Site({
  es,
  path,
  children,
  alternate,
  active = path,
}: {
  es: boolean;
  path: string;
  children: React.ReactNode;
  alternate?: string;
  active?: string;
}) {
  return (
    <div className="podoi" lang={es ? "es" : "en"}>
      <nav aria-label={es ? "Principal" : "Main"}>
        <Link className="logo" href={url("/", es)}>
          ☀ Podoi
        </Link>
        {routes.map(([href, spanish, english]) => (
          <Link
            key={href}
            href={url(href, es)}
            aria-current={active === href ? "page" : undefined}
          >
            {es ? spanish : english}
          </Link>
        ))}
        <span className="languages">
          {[true, false].map((lang) => (
            <a
              key={String(lang)}
              hrefLang={lang ? "es" : "en"}
              lang={lang ? "es" : "en"}
              aria-current={es === lang ? "true" : undefined}
              href={lang !== es && alternate ? alternate : url(path, lang)}
            >
              {lang ? "ES" : "EN"}
            </a>
          ))}
        </span>
      </nav>
      <main>{children}</main>
      <footer>
        © Podoi Tech LLC{" "}
        <Link href={url("/about", es) + "#contact"}>
          {es ? "Contacto" : "Contact"}
        </Link>
        <Link href="/admin" prefetch={false}>
          {es ? "Editor privado" : "Private editor"}
        </Link>
      </footer>
    </div>
  );
}
export function Cards({ entries, es }: { entries: Entry[]; es: boolean }) {
  return (
    <div className="tiles">
      {entries.map((p) => (
        <article key={p.id}>
          <small>
            {new Date(p.created_at).toLocaleDateString(es ? "es-MX" : "en-US", {
              dateStyle: "long",
              timeZone: "UTC",
            })}
          </small>
          <h2>{p.title}</h2>
          <p>{p.excerpt}</p>
          <Link href={entryUrl(p)}>{es ? "Leer" : "Read"} →</Link>
        </article>
      ))}
    </div>
  );
}
