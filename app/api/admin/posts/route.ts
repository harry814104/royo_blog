import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { listAdminPosts, upsertPost, type UpsertPostInput } from "@/lib/posts";
import { isSupabaseConfigured } from "@/lib/supabase";

export async function GET() {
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
    const posts = await listAdminPosts();
    return NextResponse.json({ posts });
  } catch (err) {
    const message = err instanceof Error ? err.message : "讀取文章失敗";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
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
    const body = (await request.json()) as Partial<UpsertPostInput>;
    if (!body.title?.trim()) {
      return NextResponse.json({ error: "請輸入文章標題" }, { status: 400 });
    }

    const saved = await upsertPost({
      id: body.id,
      cat: body.cat ?? "diary",
      title: body.title,
      date: body.date ?? new Date().toISOString().slice(0, 10),
      excerpt: body.excerpt ?? "",
      lead: body.lead,
      cover: body.cover,
      tags: body.tags,
      journeySlug: body.journeySlug ?? null,
      movie: body.movie ?? null,
      bodyMd: body.bodyMd ?? "",
      draft: Boolean(body.draft),
    });

    revalidatePath("/");
    revalidatePath("/journal");
    revalidatePath(`/journal/${saved.id}`);
    revalidatePath("/sitemap.xml");

    return NextResponse.json({ post: saved });
  } catch (err) {
    const message = err instanceof Error ? err.message : "儲存文章失敗";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
