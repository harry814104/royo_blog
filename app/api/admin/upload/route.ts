import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { createPresignedImageUpload, isR2Configured } from "@/lib/r2";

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
    };

    const result = await createPresignedImageUpload({
      contentType: body.contentType ?? "image/webp",
      folder: body.folder ?? "journal",
    });

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "產生上傳連結失敗";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
