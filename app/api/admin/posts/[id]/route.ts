import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { deletePost, getAdminPost } from "@/lib/posts";
import { isSupabaseConfigured } from "@/lib/supabase";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "未登入" }, { status: 401 });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "尚未設定 Supabase 環境變數" },
      { status: 500 }
    );
  }

  try {
    const { id } = await context.params;
    const post = await getAdminPost(id);
    if (!post) {
      return NextResponse.json({ error: "找不到文章" }, { status: 404 });
    }
    return NextResponse.json({ post });
  } catch (err) {
    const message = err instanceof Error ? err.message : "讀取文章失敗";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "未登入" }, { status: 401 });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "尚未設定 Supabase 環境變數" },
      { status: 500 }
    );
  }

  try {
    const { id } = await context.params;
    await deletePost(id);
    revalidatePath("/");
    revalidatePath("/journal");
    revalidatePath(`/journal/${id}`);
    revalidatePath("/sitemap.xml");
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "刪除文章失敗";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
