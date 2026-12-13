import { notFound, redirect } from "next/navigation";
import PostEditor from "@/components/admin/PostEditor";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { getAdminPost } from "@/lib/posts";

export const dynamic = "force-dynamic";

export default async function AdminEditPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!(await isAdminAuthenticated())) redirect("/admin");
  const { id } = await params;
  const post = await getAdminPost(id);
  if (!post) notFound();

  return <PostEditor initialPost={post} />;
}
