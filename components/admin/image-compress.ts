"use client";

// 在瀏覽器端將手機／相機原圖縮放至長邊 2000px 並轉成高畫質 WebP，再直傳 Cloudflare R2。

export interface UploadedImage {
  publicUrl: string;
  key: string;
  originalName: string;
  sizeKb: number;
}

async function loadImageSource(
  file: File
): Promise<{ width: number; height: number; draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void; cleanup: () => void }> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
        cleanup: () => bitmap.close(),
      };
    } catch {
      // 某些格式（如部分 HEIC/特殊 JPEG）退回 <img>
    }
  }

  const url = URL.createObjectURL(file);
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error(`無法讀取圖片：${file.name}`));
    el.src = url;
  });

  return {
    width: img.naturalWidth,
    height: img.naturalHeight,
    draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
    cleanup: () => URL.revokeObjectURL(url),
  };
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}

export async function compressImageForWeb(
  file: File,
  maxEdge = 2000,
  quality = 0.85
): Promise<{ blob: Blob; contentType: string }> {
  // GIF 保留原檔以免破壞動畫
  if (file.type === "image/gif") {
    return { blob: file, contentType: "image/gif" };
  }

  const src = await loadImageSource(file);
  try {
    const longest = Math.max(src.width, src.height);
    const scale = longest > maxEdge ? maxEdge / longest : 1;
    const width = Math.max(1, Math.round(src.width * scale));
    const height = Math.max(1, Math.round(src.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("無法初始化圖片壓縮畫布");

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    src.draw(ctx, width, height);

    const webp = await canvasToBlob(canvas, "image/webp", quality);
    if (webp && webp.type === "image/webp") {
      return { blob: webp, contentType: "image/webp" };
    }

    const jpeg = await canvasToBlob(canvas, "image/jpeg", quality);
    if (jpeg) {
      return { blob: jpeg, contentType: "image/jpeg" };
    }

    return { blob: file, contentType: file.type || "image/jpeg" };
  } finally {
    src.cleanup();
  }
}

export async function uploadSingleImageToR2(
  file: File,
  folder: "journal" | "journey" | "cover" = "journal"
): Promise<UploadedImage> {
  const { blob, contentType } = await compressImageForWeb(file);

  const presignRes = await fetch("/api/admin/upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contentType, folder, sizeBytes: blob.size }),
  });

  if (!presignRes.ok) {
    const err = (await presignRes.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || "無法取得 R2 上傳權限");
  }

  const { uploadUrl, publicUrl, key } = (await presignRes.json()) as {
    uploadUrl: string;
    publicUrl: string;
    key: string;
  };

  const putRes = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": contentType },
    body: blob,
  });

  if (!putRes.ok) {
    throw new Error(
      `上傳 R2 失敗（HTTP ${putRes.status}），請確認 R2 Bucket 的 CORS 設定`
    );
  }

  return {
    publicUrl,
    key,
    originalName: file.name,
    sizeKb: Math.max(1, Math.round(blob.size / 1024)),
  };
}

export async function uploadImagesBatch(
  files: File[],
  folder: "journal" | "journey" | "cover",
  onProgress?: (done: number, total: number) => void
): Promise<UploadedImage[]> {
  const results: UploadedImage[] = new Array(files.length);
  let nextIndex = 0;
  let completed = 0;
  const concurrency = Math.min(3, files.length);

  async function worker() {
    while (nextIndex < files.length) {
      const idx = nextIndex;
      nextIndex += 1;
      results[idx] = await uploadSingleImageToR2(files[idx], folder);
      completed += 1;
      onProgress?.(completed, files.length);
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  return results;
}
