import Link from "next/link";
import Image from "next/image";
import { getPublishedPosts } from "@/lib/posts";
import {
  Site,
  url,
  isTutorial,
  entryUrl,
  type Options,
  type Entry,
} from "@/components/PublicSite";
import LiveLab from "@/components/LiveLab";
import Contact from "@/components/Contact";
import { Suspense } from "react";
export default async function Home({ searchParams }: Options) {
  const es = (await searchParams).lang === "es";
  const entries: Entry[] = await getPublishedPosts();
  const local = entries.filter(
    (p) => (p.language ?? "en") === (es ? "es" : "en"),
  );
  const note = local.find((p) => !isTutorial(p)),
    guide = local.find(isTutorial);
  return (
    <Site path="/" es={es}>
      <header className="cover">
        <div>
          <small>Jose R. · Podoi Tech LLC</small>
          <h1>
            {es ? "Lo que construyo" : "What I build"}
            <br />
            {es ? "y lo que " : "and what I "}
            <em>{es ? "aprendo." : "learn."}</em>
          </h1>
          <p>
            {es
              ? "¿Cuándo conviene viajar a Oaxaca? ¿Es confiable esta oferta de trabajo? Aquí comparto las herramientas que hago para resolver esas dudas y cómo las construyo."
              : "When should you visit Oaxaca? Can you trust that job listing? I share the tools I build to answer these questions and how I make them."}
          </p>
          <Link className="action" href={url("/projects", es)}>
            {es ? "Ver mis proyectos" : "Explore my projects"} →
          </Link>
        </div>
        <aside>
          <Image
            src="/oaxaca.svg"
            width={500}
            height={220}
            loading="eager"
            alt={es ? "Un día soleado en Oaxaca" : "A sunny day in Oaxaca"}
          />
          <div>
            <small>Con Calma · Oaxaca, {es ? "México" : "Mexico"}</small>
            <h2>{es ? "¿Habrá mucha gente?" : "Will it be crowded?"}</h2>
            <p>
              {es
                ? "En diciembre, Oaxaca alcanza 4 de 5 en afluencia. Compare fechas antes de reservar."
                : "Oaxaca scores 4 out of 5 for crowds in December. Compare dates before you book."}
            </p>
            <div className="facts">
              <b>{es ? "27 °C de máxima" : "27°C high"}</b>
              <b>{es ? "3 días de lluvia" : "3 rainy days"}</b>
              <a href="https://goconcalma.com">
                {es ? "Ver el mapa" : "View map"} ↗
              </a>
            </div>
          </div>
        </aside>
      </header>
      <section className="chapter" id="projects">
        <h2>{es ? "En qué estoy trabajando" : "What I’m working on"}</h2>
        <div className="tiles">
          <article>
            <small>{es ? "Proyecto" : "Project"} · JobSentry</small>
            <h3>
              {es
                ? "Antes de enviar su currículum"
                : "Before you send your résumé"}
            </h3>
            <p>
              {es
                ? "Revise el lenguaje del anuncio y la antigüedad del dominio del reclutador."
                : "Check the wording of the job listing and the age of the recruiter’s domain."}
            </p>
            <a href="https://jobsentry.net">JobSentry ↗</a>
          </article>
          <article>
            <small>{es ? "Bitácora" : "Build notes"}</small>
            <h3>
              {note?.title ??
                (es ? "Viajar con menos gente" : "Travel with fewer crowds")}
            </h3>
            <p>
              {note?.excerpt ??
                (es
                  ? "Con Calma ahora permite recibir avisos de temporada tranquila."
                  : "Con Calma offers email alerts for quieter months.")}
            </p>
            <Link href={note ? entryUrl(note) : url("/blog", es)}>
              {es ? "Ver la bitácora" : "Build notes"} →
            </Link>
          </article>
          <article>
            <small>{es ? "Tutoriales" : "Tutorials"}</small>
            <h3>
              {guide?.title ??
                (es ? "Un espacio para enseñar" : "A place to teach")}
            </h3>
            <p>
              {guide?.excerpt ??
                (es
                  ? "Estoy preparando guías sobre cómo desarrollo y mantengo mis aplicaciones."
                  : "I’m preparing guides on building and running my apps.")}
            </p>
            <Link href={guide ? entryUrl(guide) : url("/tutorials", es)}>
              {es ? "Ir a tutoriales" : "Browse tutorials"} →
            </Link>
          </article>
        </div>
      </section>
      <Suspense fallback={null}>
        <LiveLab es={es} />
      </Suspense>
      <Contact es={es} />
    </Site>
  );
}
