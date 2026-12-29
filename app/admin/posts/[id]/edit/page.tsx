import { recoveryKey } from "@/lib/recovery-key";
import StudioNav from "@/components/admin/StudioNav";
import { reportSource } from "@/lib/reports";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getPostByIdForAdmin } from "@/lib/posts";
import PostEditor from "@/components/admin/PostEditor";
import { saveDraftAction } from "@/app/admin/posts/actions";

export default async function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[1-9]\d{0,8}$/.test(id)) notFound();
  const post = await getPostByIdForAdmin(Number(id));
  if (!post) notFound();
  const scope = "post-"+post.id;
  return <PostEditor recoverySecret={await recoveryKey(scope)} scope={scope} navigation={<StudioNav />} report={reportSource(post.slug)} key={scope+"-"+post.revision} post={post} action={saveDraftAction.bind(null, post.id, post.revision, undefined)} />;
}
