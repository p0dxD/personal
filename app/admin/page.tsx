import {topArticles} from "@/lib/read-counts";
import StudioNav from "@/components/admin/StudioNav";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getAllPostsForAdmin } from "@/lib/posts";
import { deletePostAction, withdrawAction } from "@/app/admin/posts/actions";
import DeleteButton from "@/components/admin/DeleteButton";
import panel from "./panel.module.css";
import styles from "./studio.module.css";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage({
  searchParams,
}: { searchParams: Promise<Record<string,string|string[]|undefined>> }) {
  await requireAdmin();
  const posts = await getAllPostsForAdmin();
  const ranking=await topArticles();
  const { conflict, estado, idioma, q } = await searchParams;
  const lang = idioma === "es" || idioma === "en" ? idioma : "";
  const term = typeof q === "string" ? q.trim() : "";
  const matches = posts.filter(post => (!lang || post.language === lang) &&
    [post.title,post.slug,...post.tags].some(value => value.toLocaleLowerCase().includes(term.toLocaleLowerCase())));
  const scheduled = matches.filter(post => post.publish_at)
    .sort((a,b) => a.publish_at!.getTime()-b.publish_at!.getTime());
  const views = [
    {id:"todas",label:"Todas",items:matches},
    {id:"borradores",label:"Borradores",items:matches.filter(post => !post.publish_at && (!post.published || post.has_draft))},
    {id:"programadas",label:"Programadas",items:scheduled},
    {id:"publicadas",label:"Publicadas",items:matches.filter(post => post.published)},
  ];
  const active = views.find(view => view.id===estado) ?? views[0];
  const next = scheduled[0];
  function href(id:string) {
    const params = new URLSearchParams({estado:id});
    if (lang) params.set("idioma",lang);
    if (term) params.set("q",term);
    return "/admin?"+params;
  }
  const groups = new Map(posts.map(post => [post.translation_group + post.language, post]));
  return (
    <main className={styles.studio} lang="es">
      <StudioNav current="posts" />
      <small>Podoi · Área privada</small>
      <h1>Publicaciones</h1>
      <form className={panel.search} action="/admin" method="get">
        <input type="hidden" name="estado" value={active.id}/>
        <label>Buscar por título, dirección o etiqueta
          <input type="search" name="q" defaultValue={term}/>
        </label>
        <label>Idioma
          <select name="idioma" defaultValue={lang}>
            <option value="">Ambos</option><option value="es">Español</option><option value="en">Inglés</option>
          </select>
        </label>
        <button>Buscar</button>
        <Link href="/admin">Ver todo</Link>
      </form>
      <nav aria-label="Estado editorial" className={panel.views}>
        {views.map(view=><Link key={view.id} href={href(view.id)} aria-current={active===view?"page":undefined}>
          {view.label}<strong>{view.items.length}</strong>
        </Link>)}
      </nav>
      <p>Una entrada publicada también puede tener un borrador o cambios programados. Cada idioma se cuenta por separado.</p>
      <div className={panel.highlights}>
        <section>
          <small>Próxima publicación · UTC</small>
          {next ? <>
            <p><strong>{next.title}</strong> · {next.language.toUpperCase()}<br/>
              <time dateTime={next.publish_at!.toISOString()}>{next.publish_at!.toISOString().slice(0,16).replace("T"," ")}</time>
            </p>
            <Link href={`/admin/posts/${next.id}/review`}>Revisar programación</Link>
          </> : <p>Sin publicaciones programadas en esta selección.</p>}
        </section>
        <section>
          <small>Aperturas · Todo el sitio</small>
          {ranking && <strong className={panel.total}>{Number(ranking[0]?.total ?? 0).toLocaleString("es-MX")}</strong>}
          <details>
        <summary>Artículos más abiertos · Most opened articles</summary>
        <p>Aperturas acumuladas desde la instalación. Incluyen recargas y pueden incluir robots. No se identifican personas.</p>
        {!ranking ? <p>Estadísticas no disponibles. Vuelva a cargar la página.</p> :
          !ranking.length ? <p>Aún no hay aperturas.</p> :
          <ol>{ranking.map(row=><li key={row.id}>
            <Link href={`/admin/posts/${row.id}/review`}>{row.title} · {row.language.toUpperCase()}</Link> — {row.opens}
          </li>)}</ol>}
          </details>
        </section>
      </div>
      <h2>{active.label} · {active.items.length}</h2>
      {posts.length>0 && !active.items.length && <p>No hay entradas con estos filtros. Seleccione «Ver todo» para regresar.</p>}
      {conflict && <p role="alert">La entrada cambió en otra sesión. Revise la versión actual antes de continuar.</p>}
      <p>Cada idioma tiene su propia revisión. Guardar un borrador conserva la versión que sus lectores ya pueden ver.</p>
      {posts.length === 0 && <article>Escriba su primera nota o tutorial con «Nueva entrada».</article>}
      {active.items.map(post => {
        const alternate = post.language === "es" ? "en" : "es";
        const translation = groups.get(post.translation_group + alternate);
        return (
          <article key={post.id}>
            <small>{post.section === "tutorial" ? "Tutorial" : "Bitácora"} · {post.language.toUpperCase()} · {
              post.published ? (post.has_draft ? "Publicado con cambios en revisión" : "Publicado") : "Borrador"
            }</small>
            {post.publish_at && <p>Programada para {post.publish_at.toISOString().slice(0,16).replace("T"," ")} UTC · Entre en Revisar para cancelar.</p>}
            <h2 lang={post.language}>{post.title}</h2>
            <p>Revisión {post.revision} · {new Date(post.updated_at).toLocaleDateString("es-MX")}</p>
            <nav>
              <Link className={styles.primary} href={`/admin/posts/${post.id}/edit`}>Editar</Link>
              <Link href={`/admin/posts/${post.id}/history`}>Historial</Link>
              <Link href={`/admin/posts/${post.id}/review`}>Revisar</Link>
              <Link href={translation ? `/admin/posts/${translation.id}/edit` : `/admin/posts/new?from=${post.id}`}>
                {translation ? "Editar" : "Crear"} {alternate === "en" ? "versión en inglés" : "versión en español"}
              </Link>
              {post.published ?
                <form action={withdrawAction.bind(null, post.id, post.revision)}><button>Retirar del sitio</button></form>
                : <DeleteButton action={deletePostAction.bind(null, post.id, post.revision)} />}
            </nav>
          </article>
        );
      })}
    </main>
  );
}
