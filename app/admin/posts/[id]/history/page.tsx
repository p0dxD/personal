import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import StudioNav from "@/components/admin/StudioNav";
import MarkdownRenderer from "@/components/MarkdownRenderer";
import { requireAdmin } from "@/lib/auth";
import {
  getPostByIdForAdmin,
  historyList,
  pastRevision,
  updatePost,
} from "@/lib/posts";
import styles from "@/app/admin/studio.module.css";

function label(number: number) {
  return number === 0 ? "Publicación inicial conservada" : "Revisión " + number;
}

export default async function History({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ revision?: string; conflict?: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[1-9]\d{0,8}$/.test(id)) notFound();
  const post = await getPostByIdForAdmin(Number(id));
  if (!post) notFound();
  const { revision, conflict } = await searchParams;
  const rows = await historyList(post.id);
  const selected =
    revision === undefined ? rows[0]?.revision : Number(revision);
  if (
    revision !== undefined &&
    !rows.some((row) => String(row.revision) === revision)
  )
    notFound();
  const prior =
    selected === undefined ? undefined : await pastRevision(post.id, selected);
  const base = "/admin/posts/" + id;
  const current = post.revision;
  async function restore(form: FormData) {
    "use server";
    await requireAdmin();
    if (selected === undefined || form.get("confirm") !== "yes") return;
    const source = await pastRevision(Number(id), selected);
    if (
      !source ||
      !(await updatePost(Number(id), current, {
        title: source.title,
        excerpt: source.excerpt,
        content: source.content,
        tags: source.tags,
        cover: source.cover ?? null,
        slug: "",
      }))
    )
      redirect(base + "/history?conflict=1&revision=" + selected);
    revalidatePath("/admin");
    redirect(base + "/review");
  }
  return (
    <main className={styles.studio} lang="es">
      <StudioNav />
      <small>
        Historial · {post.language.toUpperCase()} · Revisión actual {current}
      </small>
      <h1>{post.title}</h1>
      <Link href={base + "/review"}>Ver revisión actual</Link>
      {conflict && (
        <p role="alert">
          La entrada cambió en otra pestaña. Revise el texto actual antes de
          volver a restaurar.
        </p>
      )}
      {!rows.length && (
        <p>
          Aún no hay revisiones anteriores. Al guardar un cambio se conservará
          la revisión actual.
        </p>
      )}
      {prior && (
        <div className={styles.history}>
          <nav aria-label="Revisiones anteriores">
            {rows.map((row) => (
              <Link
                key={row.revision}
                href={base + "/history?revision=" + row.revision}
                aria-current={row.revision === selected ? "page" : undefined}
              >
                {label(row.revision)} ·{" "}
                {row.was_public ? "Publicada" : "Borrador"}
                <br />
                {row.title}
                <br />
                <time dateTime={new Date(row.saved_at).toISOString()}>
                  {new Date(row.saved_at).toLocaleString("es-MX", {
                    timeZone: "UTC",
                  })}{" "}
                  UTC
                </time>
              </Link>
            ))}
          </nav>
          <section>
            <article lang={post.language}>
              <small>{label(prior.revision)}</small>
              <h2>{prior.title}</h2>
              <Image
                unoptimized
                src={
                  prior.cover ||
                  (post.section === "tutorial"
                    ? "/tutorial.webp"
                    : "/bitacora.webp")
                }
                width={440}
                height={293}
                alt="Portada anterior"
                style={{ maxWidth: "100%", height: "auto" }}
              />
              <p>{prior.excerpt}</p>
              <p>{prior.tags.join(" · ")}</p>
              <div className={styles.preview}>
                <MarkdownRenderer content={prior.content} />
              </div>
            </article>
            <details>
              <summary>Comparar con el texto actual</summary>
              <h2>{post.title}</h2>
              <p>{post.excerpt}</p>
              <p>{post.tags.join(" · ")}</p>
              <pre>{post.content}</pre>
            </details>
            <form key={selected} action={restore}>
              <p>
                Se conservará la revisión actual. Los lectores seguirán viendo
                la última publicación aprobada.
              </p>
              <label>
                <input type="checkbox" name="confirm" value="yes" required />{" "}
                Quiero recuperar esta revisión en un nuevo borrador.
              </label>
              <button className={styles.primary}>
                Restaurar como borrador
              </button>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
