// Server-only Cloudflare R2（S3 相容）預簽名上傳工具

import crypto from "node:crypto";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

let cachedS3: S3Client | null = null;

export function isR2Configured(): boolean {
  return Boolean(
    process.env.R2_ENDPOINT?.trim() &&
      process.env.R2_ACCESS_KEY_ID?.trim() &&
      process.env.R2_SECRET_ACCESS_KEY?.trim() &&
      process.env.R2_BUCKET?.trim() &&
      process.env.R2_PUBLIC_URL?.trim()
  );
}

function getS3Client(): S3Client {
  if (!cachedS3) {
    cachedS3 = new S3Client({
      region: "auto",
      endpoint: process.env.R2_ENDPOINT!.trim(),
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID!.trim(),
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!.trim(),
      },
    });
  }
  return cachedS3;
}

const ALLOWED_TYPES = new Set([
  "image/webp",
  "image/jpeg",
  "image/png",
  "image/avif",
  "image/gif",
]);

function extFromContentType(contentType: string): string {
  switch (contentType) {
    case "image/webp":
      return "webp";
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/avif":
      return "avif";
    case "image/gif":
      return "gif";
    default:
      return "webp";
  }
}

export async function createPresignedImageUpload(input: {
  contentType: string;
  folder?: "journal" | "journey" | "cover";
}): Promise<{ uploadUrl: string; publicUrl: string; key: string }> {
  if (!isR2Configured()) {
    throw new Error("尚未設定 Cloudflare R2 環境變數");
  }

  const contentType = input.contentType.toLowerCase().trim();
  if (!ALLOWED_TYPES.has(contentType)) {
    throw new Error(`不支援的圖片格式：${contentType}`);
  }

  const now = new Date();
  const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const folder = input.folder ?? "journal";
  const rand = crypto.randomBytes(6).toString("hex");
  const ext = extFromContentType(contentType);
  const key = `${folder}/${ym}/${Date.now()}-${rand}.${ext}`;

  const bucket = process.env.R2_BUCKET!.trim();
  const publicBase = process.env.R2_PUBLIC_URL!.trim().replace(/\/+$/, "");

  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    ContentType: contentType,
    CacheControl: "public, max-age=31536000, immutable",
  });

  const uploadUrl = await getSignedUrl(getS3Client(), command, { expiresIn: 300 });
  const publicUrl = `${publicBase}/${key}`;

  return { uploadUrl, publicUrl, key };
}
