import { getPublishedPosts } from "@/lib/posts";
import { Cards, Site, isTutorial, type Entry } from "./PublicSite";
export default async function Journal({
  es,
  tutorial = false,
}: {
  es: boolean;
  tutorial?: boolean;
}) {
  const posts: Entry[] = await getPublishedPosts();
  const group = posts.filter((p) => isTutorial(p) === tutorial);
  const local = group.filter(
    (p) => (p.language ?? "en") === (es ? "es" : "en"),
  );
  const other = group.filter(
    (p) =>
      !local.includes(p) &&
      (!p.translation_group ||
        !local.some((l) => l.translation_group === p.translation_group)),
  );
  return (
    <Site path={tutorial ? "/tutorials" : "/blog"} es={es}>
      <header className="intro">
        <small>Podoi · Jose R.</small>
        <h1>
          {tutorial
            ? es
              ? "Tutoriales"
              : "Tutorials"
            : es
              ? "Bitácora"
              : "Build notes"}
        </h1>
        <p>
          {tutorial
            ? es
              ? "Guías paso a paso para practicar y comprobar el resultado."
              : "Step-by-step guides with ways to check your results."
            : es
              ? "Qué construí, qué cambió, los datos y las mejoras."
              : "What I built, what changed, the data and improvements."}
        </p>
      </header>
      {local.length > 0 && <Cards entries={local} es={es} />}
      {!group.length && (
        <p>
          {es
            ? "Aún no hay publicaciones disponibles."
            : "No posts available yet."}
        </p>
      )}
      {other.length > 0 && (
        <section className="chapter">
          <h2>{es ? "Disponibles en inglés" : "Available in Spanish"}</h2>
          <Cards entries={other} es={es} />
        </section>
      )}
    </Site>
  );
}
