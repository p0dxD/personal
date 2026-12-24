import { Site, type Options, url } from "@/components/PublicSite";
import Contact from "@/components/Contact";
import Link from "next/link";
export default async function About({ searchParams }: Options) {
  const es = (await searchParams).lang === "es";
  return (
    <Site path="/about" es={es}>
      <header className="cover">
        <div>
          <small>{es ? "Fundador" : "Founder"} · Podoi Tech LLC</small>
          <h1>
            {es ? "Hola, soy " : "Hi, I’m "}
            <em>Jose R.</em>
          </h1>
          <p>
            {es
              ? "Desarrollo aplicaciones para resolver problemas cotidianos. Me interesa tanto lo que ve la persona en pantalla como la infraestructura que mantiene el servicio en marcha."
              : "I build apps to solve everyday problems. I care as much about what you see on screen as the infrastructure that keeps the service running."}
          </p>
          <Link className="action" href={url("/projects", es)}>
            {es ? "Ver mis proyectos" : "Explore my projects"} →
          </Link>
        </div>
        <aside>
          <div>
            <small>{es ? "En qué trabajo" : "What I do"}</small>
            <h2>
              {es
                ? "Aplicaciones, datos e infraestructura"
                : "Apps, data and infrastructure"}
            </h2>
            <p>
              {es
                ? "En Con Calma trabajo con mapas y datos de turismo. En JobSentry combino el análisis de texto con señales del dominio. Creé Rendimiento para probar y desplegar mis aplicaciones en Kubernetes."
                : "I work with maps and tourism data in Con Calma. JobSentry combines text analysis with domain information. I built Rendimiento to test and deploy my apps on Kubernetes."}
            </p>
          </div>
        </aside>
      </header>
      <section className="chapter">
        <h2>{es ? "Herramientas que uso" : "Tools I use"}</h2>
        <div className="facts">
          {[
            "Java",
            "Python",
            "React",
            "PostgreSQL",
            "Kubernetes",
            "Ollama",
            "Go",
            "TypeScript",
          ].map((t) => (
            <b key={t}>{t}</b>
          ))}
        </div>
      </section>
      <Contact es={es} />
    </Site>
  );
}
