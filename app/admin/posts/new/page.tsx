import { recoveryKey } from "@/lib/recovery-key";
import StudioNav from "@/components/admin/StudioNav";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getPostByIdForAdmin } from "@/lib/posts";
import PostEditor from "@/components/admin/PostEditor";
import { saveDraftAction } from "@/app/admin/posts/actions";

export default async function NewPostPage({
  searchParams,
}: { searchParams: Promise<{ from?: string }> }) {
  await requireAdmin();
  const { from } = await searchParams;
  if (from && !/^[1-9]\d{0,8}$/.test(from)) notFound();
  const source = from ? await getPostByIdForAdmin(Number(from)) : undefined;
  if (from && !source) notFound();
  const scope = source ? "translation-"+source.id : "new";
  return <PostEditor key={scope} recoverySecret={await recoveryKey(scope)} scope={scope} navigation={<StudioNav current="new" />} source={source ?? undefined} action={saveDraftAction.bind(null, null, 0, source?.id)} />;
}
