"use client";

import { useRef, useState } from "react";
import {
  uploadImagesBatch,
  type UploadedImage,
} from "@/components/admin/image-compress";

export default function PhotoUploader({
  multiple = false,
  folder = "journal",
  label,
  onUploaded,
  className = "",
}: {
  multiple?: boolean;
  folder?: "journal" | "journey" | "cover";
  label?: string;
  onUploaded: (images: UploadedImage[]) => void;
  className?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");

  async function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList);
    setBusy(true);
    setError("");
    setProgress(`壓縮上傳中 0 / ${files.length}...`);

    try {
      const uploaded = await uploadImagesBatch(files, folder, (done, total) => {
        setProgress(`壓縮上傳中 ${done} / ${total}...`);
      });
      onUploaded(uploaded);
      setProgress("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "上傳失敗");
      setProgress("");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className={className}>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple={multiple}
        onChange={handleChange}
        className="hidden"
      />
      <button
        type="button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        className="inline-flex items-center gap-2 rounded-[var(--radius-pill)] border border-[color:var(--sc-line)] bg-paper px-4 py-2 text-xs font-medium text-ink transition-colors hover:border-forest hover:text-forest disabled:opacity-60"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-4 w-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <circle cx="8.5" cy="10" r="1.5" />
          <path d="m21 15-5-5L5 19" />
        </svg>
        {busy ? progress : label ?? (multiple ? "批次上傳照片" : "上傳圖片")}
      </button>
      {error && <p className="mt-1.5 text-xs text-brick">{error}</p>}
    </div>
  );
}
