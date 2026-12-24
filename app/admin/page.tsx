import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getAllPostsForAdmin } from "@/lib/posts";
import { deletePostAction, withdrawAction } from "@/app/admin/posts/actions";
import { logout } from "@/app/admin/login/actions";
import DeleteButton from "@/components/admin/DeleteButton";
import { reportSettings } from "@/lib/reports";
import styles from "./studio.module.css";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage({
  searchParams,
}: { searchParams: Promise<{ conflict?: string }> }) {
  await requireAdmin();
  const posts = await getAllPostsForAdmin();
  const { conflict } = await searchParams;
  const groups = new Map(posts.map(post => [post.translation_group + post.language, post]));
  return (
    <main className={styles.studio} lang="es">
      <header>
        <div><small>Podoi · Área privada</small><h1>Publicaciones</h1></div>
        <nav>
          <Link className={styles.primary} href="/admin/posts/new">Nueva entrada</Link>
          {reportSettings() && <Link href="/admin/informes">Importar de Rendimiento</Link>}
          <form action={logout}><button>Salir</button></form>
        </nav>
      </header>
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
            <h2 lang={post.language}>{post.title}</h2>
            <p>Revisión {post.revision} · {new Date(post.updated_at).toLocaleDateString("es-MX")}</p>
            <nav>
              <Link className={styles.primary} href={`/admin/posts/${post.id}/edit`}>Editar</Link>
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
