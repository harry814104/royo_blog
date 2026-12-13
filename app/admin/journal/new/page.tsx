import { redirect } from "next/navigation";
import PostEditor from "@/components/admin/PostEditor";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { isCategoryKey } from "@/lib/markdown";

export const dynamic = "force-dynamic";

export default async function AdminNewPostPage({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string }>;
}) {
  if (!(await isAdminAuthenticated())) redirect("/admin");
  const sp = await searchParams;
  const defaultCat = isCategoryKey(sp.cat) ? sp.cat : "diary";

  return <PostEditor defaultCat={defaultCat} />;
}
