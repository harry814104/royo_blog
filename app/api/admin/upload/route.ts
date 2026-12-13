import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { createPresignedImageUpload, isR2Configured } from "@/lib/r2";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "未登入" }, { status: 401 });
  }
  if (!isR2Configured()) {
    return NextResponse.json(
      { error: "尚未設定 Cloudflare R2 環境變數" },
      { status: 500 }
    );
  }

  try {
    const body = (await request.json()) as {
      contentType?: string;
      folder?: "journal" | "journey" | "cover";
      sizeBytes?: number;
      postId?: string;
      journeySlug?: string;
    };

    const folder = body.folder ?? "journal";
    const result = await createPresignedImageUpload({
      contentType: body.contentType ?? "image/webp",
      folder,
    });

    // 同步紀錄進 tb_media（不阻塞上傳流程）
    if (isSupabaseConfigured()) {
      try {
        const supabase = getSupabaseAdmin();
        await supabase.from("tb_media").insert({
          r2_key: result.key,
          public_url: result.publicUrl,
          folder,
          size_bytes:
            typeof body.sizeBytes === "number" ? Math.round(body.sizeBytes) : null,
          post_id: body.postId?.trim() || null,
          journey_slug: body.journeySlug?.trim() || null,
        });
      } catch (logErr) {
        console.error("[media] tb_media insert skipped:", logErr);
      }
    }

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "產生上傳連結失敗";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
