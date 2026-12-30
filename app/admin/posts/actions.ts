"use server";

import sharp from "sharp";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import * as posts from "@/lib/posts";
import { slugify } from "@/components/admin/slug";

export async function saveDraftAction(
  id: number | null,
  revision: number,
  sourceId: number | undefined,
  _previous: string,
  form: FormData
): Promise<string | number> {
  await requireAdmin();
  const value = (key: string) => String(form.get(key) ?? "").trim();
  const title = value("title");
  let cover: string | null = null;
  const image = value("cover");
  if (image === "keep" && (id || sourceId)) {
    const existing = await posts.getPostByIdForAdmin((id || sourceId)!);
    cover = existing?.cover ?? null;
  } else if (image) {
    try {
      if (image.length > 800000 || !/^data:image\/(jpeg|webp);base64,/.test(image)) throw Error();
      const bytes = Buffer.from(image.split(",")[1], "base64");
      const photo = sharp(bytes, {limitInputPixels: 1440 * 1440});
      const format = (await photo.metadata()).format;
      if (format !== "jpeg" && format !== "webp") throw Error();
      cover = "data:image/webp;base64," + (await photo.webp({quality:84}).toBuffer()).toString("base64");
    } catch { return "Revise la imagen de portada y vuelva a guardar."; }
  }
  const data = {
    cover,
    title,
    slug: slugify(value("slug") || title),
    excerpt: value("excerpt"),
    content: String(form.get("content") ?? ""),
    tags: value("tags").split(",").map(tag => tag.trim()).filter(Boolean),
  };
  if (!title || (!id && !data.slug) || !data.content.trim()) {
    return "Escriba un título, una dirección válida y el contenido.";
  }

  let savedId = id;
  try {
    if (id) {
      if (!await posts.updatePost(id, revision, data)) {
        return "La revisión cambió. Copie su texto y vuelva a abrir la entrada antes de guardar.";
      }
    } else {
      const created = await posts.createPost({
        ...data,
        language: value("language") === "en" ? "en" : "es",
        section: value("section") === "tutorial" ? "tutorial" : "blog",
      }, sourceId);
      if (!created) return "Ya no existe la entrada original. Abra el editor de nuevo.";
      savedId = created.id;
    }
  } catch (error) {
    if ((error as {code?: string}).code === "23505") {
      return "Esa dirección o traducción ya existe. Revise el panel o cambie la dirección.";
    }
    return "No se pudo guardar. Conserve su texto e inténtelo de nuevo.";
  }
  revalidatePath("/admin");
  return savedId ?? "No se pudo identificar el borrador guardado.";
}

export async function deletePostAction(id: number, revision: number) {
  await requireAdmin();
  if (!await posts.deletePost(id, revision)) redirect("/admin?conflict=1");
  revalidatePath("/admin");
}

export async function withdrawAction(id: number, revision: number) {
  await requireAdmin();
  if (!await posts.setPublished(id, revision, false)) redirect("/admin?conflict=1");
  revalidatePath("/", "layout");
}

export async function approveAction(id: number, revision: number, form: FormData) {
  await requireAdmin();
  if (form.get("approve") !== "yes") redirect(`/admin/posts/${id}/review`);
  if (!await posts.setPublished(id, revision, true)) redirect("/admin?conflict=1");
  revalidatePath("/", "layout");
  redirect("/admin");
}

export async function scheduleAction(id:number,revision:number,form:FormData) {
  await requireAdmin();
  const raw=String(form.get("when")??"");
  const cancel=form.get("cancel")==="yes";
  const at=new Date(raw+"Z");
  if(!cancel && (form.get("scheduledApproval")!=="yes" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(raw)
    || !Number.isFinite(at.getTime()) || at.getTime()<=Date.now()))
    redirect("/admin/posts/"+id+"/review?invalid=1");
  if(!await posts.schedule(id,revision,cancel?null:at))redirect("/admin?conflict=1");
  revalidatePath("/", "layout");
  redirect("/admin");
}
