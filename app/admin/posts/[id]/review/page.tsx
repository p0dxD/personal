import Image from "next/image";
import StudioNav from "@/components/admin/StudioNav";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getPostByIdForAdmin, linkedTranslationId } from "@/lib/posts";
import { approveAction, scheduleAction } from "@/app/admin/posts/actions";
import MarkdownRenderer from "@/components/MarkdownRenderer";
import styles from "@/app/admin/studio.module.css";

export default async function ReviewPage({ params,searchParams }: { searchParams:Promise<{invalid?:string}>; params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[1-9]\d{0,8}$/.test(id)) notFound();
  const post = await getPostByIdForAdmin(Number(id));
  if (!post) notFound();
  const alternate = await linkedTranslationId(post);
  const pending = post.has_draft || !post.published;
  return (
    <main className={styles.studio} lang="es">
      <StudioNav />
      <nav aria-label="Acciones de la publicación">
        <Link href={`/admin/posts/${id}/edit`}>Seguir editando</Link>
        <Link href={`/admin/posts/${id}/history`}>Historial</Link>
        <Link href={alternate ? `/admin/posts/${alternate}/edit` : `/admin/posts/new?from=${post.id}`}>
          {alternate ? "Editar" : "Crear"} versión en {post.language === "es" ? "inglés" : "español"}
        </Link>
      </nav>
      <h1>{pending ? "Revisar borrador" : "Versión publicada"}</h1>
      <small>{post.section === "tutorial" ? "Tutorial" : "Bitácora"} · {post.language.toUpperCase()} · Revisión {post.revision}</small>
      <article lang={post.language}>
        <small>{post.slug}</small>
        <h2>{post.title}</h2>
        <Image unoptimized src={post.cover || (post.section === "tutorial" ? "/tutorial.webp" : "/bitacora.webp")} width={540} height={360} alt="Portada de esta revisión" style={{maxWidth:"100%",height:"auto"}} />
        <p>{post.excerpt}</p>
        <p>{post.tags.join(" · ")}</p>
        <div className={styles.preview}><MarkdownRenderer content={post.content} /></div>
      </article>
      {(await searchParams).invalid && <p role="alert">Elija una fecha futura en UTC y confirme la revisión.</p>}
      {post.publish_at && <form action={scheduleAction.bind(null,post.id,post.revision)}>
        <p>Programada para {post.publish_at.toISOString().slice(0,16).replace("T"," ")} UTC</p>
        <button name="cancel" value="yes">Cancelar programación</button>
      </form>}
      {pending && <details>
        <summary>{post.language==="en"?"Schedule publication":"Programar publicación"}</summary>
        <form action={scheduleAction.bind(null,post.id,post.revision)}>
          <p>Guardar cambios cancela la programación. La revisión aparecerá con la primera visita a partir de la fecha indicada.</p>
          <label>Fecha y hora UTC<input type="datetime-local" name="when" required/></label>
          <label><input type="checkbox" name="scheduledApproval" required value="yes"/> Apruebo esta revisión para la fecha elegida.</label>
          <button>Programar revisión</button>
        </form>
      </details>}
      {pending && (
        <form action={approveAction.bind(null, post.id, post.revision)}>
          <label><input name="approve" value="yes" required type="checkbox" /> Apruebo la revisión {post.revision} en {post.language === "es" ? "español" : "inglés"} para su publicación.</label>
          <button className={styles.primary}>Publicar esta revisión</button>
        </form>
      )}
    </main>
  );
}
