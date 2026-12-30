import {topArticles} from "@/lib/read-counts";
import StudioNav from "@/components/admin/StudioNav";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getAllPostsForAdmin } from "@/lib/posts";
import { deletePostAction, withdrawAction } from "@/app/admin/posts/actions";
import DeleteButton from "@/components/admin/DeleteButton";
import styles from "./studio.module.css";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage({
  searchParams,
}: { searchParams: Promise<{ conflict?: string }> }) {
  await requireAdmin();
  const posts = await getAllPostsForAdmin();
  const ranking=await topArticles();
  const { conflict } = await searchParams;
  const groups = new Map(posts.map(post => [post.translation_group + post.language, post]));
  return (
    <main className={styles.studio} lang="es">
      <StudioNav current="posts" />
      <small>Podoi · Área privada</small>
      <h1>Publicaciones</h1>
      <details>
        <summary>Artículos más abiertos · Most opened articles</summary>
        <p>Aperturas acumuladas desde la instalación. Incluyen recargas y pueden incluir robots. No se identifican personas.</p>
        {!ranking ? <p>Estadísticas no disponibles. Vuelva a cargar la página.</p> :
          !ranking.length ? <p>Aún no hay aperturas.</p> :
          <ol>{ranking.map(row=><li key={row.id}>
            <Link href={`/admin/posts/${row.id}/review`}>{row.title} · {row.language.toUpperCase()}</Link> — {row.opens}
          </li>)}</ol>}
      </details>
      {conflict && <p role="alert">La entrada cambió en otra sesión. Revise la versión actual antes de continuar.</p>}
      <p>Cada idioma tiene su propia revisión. Guardar un borrador conserva la versión que sus lectores ya pueden ver.</p>
      {posts.length === 0 && <article>Escriba su primera nota o tutorial con «Nueva entrada».</article>}
      {posts.map(post => {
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
