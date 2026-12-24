import { Site, type Options } from "@/components/PublicSite";
const items = [
  [
    "Con Calma",
    "https://goconcalma.com",
    "Compare clima y afluencia por mes antes de viajar.",
    "Compare crowds and weather by month before a trip.",
  ],
  [
    "JobSentry",
    "https://jobsentry.net",
    "Detecte señales de fraude en ofertas de empleo.",
    "Spot warning signs in job listings.",
  ],
  [
    "Wellness Portal",
    "https://wellbeingportal.app",
    "Registre su descanso, sus hábitos y su estado de ánimo.",
    "Track sleep, habits and mood.",
  ],
  [
    "StockFinancia",
    "https://stockfinancia.com",
    "Compare indicadores del mercado y practique con operaciones simuladas.",
    "Compare market indicators and practice with simulated trades.",
  ],
  [
    "Rendimiento",
    "https://github.com/rendimiento-ai/rendimiento",
    "Pruebe y despliegue aplicaciones en Kubernetes.",
    "Test and deploy applications on Kubernetes.",
  ],
  [
    "SimpleRFC",
    "https://simplerfc.joserod.space",
    "Explore documentos técnicos con glosarios y diagramas.",
    "Explore technical standards with glossaries and diagrams.",
  ],
  [
    "SecPlus Study Guide",
    "https://secplus.joserod.space",
    "Practique para Security+ con tarjetas y simulacros.",
    "Study for Security+ with flashcards and practice tests.",
  ],
];
export default async function Projects({ searchParams }: Options) {
  const es = (await searchParams).lang === "es";
  return (
    <Site path="/projects" es={es}>
      <header className="intro">
        <small>Podoi Tech LLC</small>
        <h1>{es ? "Mis proyectos" : "My projects"}</h1>
      </header>
      {[items.slice(0, 4), items.slice(4)].map((group, i) => (
        <section className="chapter" key={i}>
          <h2>
            {i
              ? es
                ? "En desarrollo"
                : "In progress"
              : es
                ? "En funcionamiento"
                : "Live"}
          </h2>
          <div className="tiles">
            {group.map(([title, href, a, b]) => (
              <article key={href}>
                <h3>{title}</h3>
                <p>{es ? a : b}</p>
                <a href={href}>
                  {es ? "Visitar" : "Visit"} {title} ↗
                </a>
              </article>
            ))}
          </div>
        </section>
      ))}
    </Site>
  );
}
