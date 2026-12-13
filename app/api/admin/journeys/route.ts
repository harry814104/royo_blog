import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import type { Journey } from "@/lib/journeys";
import {
  listAdminJourneys,
  seedLocalJourneysToSupabase,
  upsertJourney,
} from "@/lib/journeys-db";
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
    const journeys = await listAdminJourneys();
    return NextResponse.json({ journeys });
  } catch (err) {
    const message = err instanceof Error ? err.message : "讀取行程失敗";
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
    const body = (await request.json()) as {
      action?: "seed";
      journey?: Journey;
      draft?: boolean;
    };

    if (body.action === "seed") {
      const count = await seedLocalJourneysToSupabase();
      revalidatePath("/");
      revalidatePath("/journey");
      revalidatePath("/sitemap.xml");
      return NextResponse.json({ ok: true, count });
    }

    if (!body.journey?.name?.trim() || !body.journey?.slug?.trim()) {
      return NextResponse.json(
        { error: "請填寫行程名稱與網址代稱（slug）" },
        { status: 400 }
      );
    }

    const saved = await upsertJourney(body.journey, Boolean(body.draft));
    revalidatePath("/");
    revalidatePath("/journey");
    revalidatePath(`/journey/${saved.journey.slug}`);
    revalidatePath("/sitemap.xml");

    return NextResponse.json({ record: saved });
  } catch (err) {
    const message = err instanceof Error ? err.message : "儲存行程失敗";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
