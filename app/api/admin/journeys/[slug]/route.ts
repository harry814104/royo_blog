import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { deleteJourney, getAdminJourney } from "@/lib/journeys-db";
import { isSupabaseConfigured } from "@/lib/supabase";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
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
    const { slug } = await context.params;
    const record = await getAdminJourney(slug);
    if (!record) {
      return NextResponse.json({ error: "找不到行程" }, { status: 404 });
    }
    return NextResponse.json({ record });
  } catch (err) {
    const message = err instanceof Error ? err.message : "讀取行程失敗";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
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
    const { slug } = await context.params;
    await deleteJourney(slug);
    revalidatePath("/");
    revalidatePath("/journey");
    revalidatePath(`/journey/${slug}`);
    revalidatePath("/sitemap.xml");
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "刪除行程失敗";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
