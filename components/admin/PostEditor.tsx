"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import PhotoUploader from "@/components/admin/PhotoUploader";
import {
  CATEGORIES,
  CATEGORY_ORDER,
  type CategoryKey,
} from "@/lib/post-meta";
import type { PostRecord } from "@/lib/posts";

function todayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(now.getDate()).padStart(2, "0")}`;
}

export default function PostEditor({
  initialPost,
  defaultCat = "diary",
}: {
  initialPost?: PostRecord | null;
  defaultCat?: CategoryKey;
}) {
  const router = useRouter();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [id, setId] = useState(initialPost?.id ?? "");
  const [cat, setCat] = useState<CategoryKey>(initialPost?.cat ?? defaultCat);
  const [title, setTitle] = useState(initialPost?.title ?? "");
  const [date, setDate] = useState(initialPost?.date ?? todayIso());
  const [excerpt, setExcerpt] = useState(initialPost?.excerpt ?? "");
  const [cover, setCover] = useState(initialPost?.cover ?? "");
  const [bodyMd, setBodyMd] = useState(initialPost?.bodyMd ?? "");

  // 電影心得欄位
  const [movieRating, setMovieRating] = useState(
    String(initialPost?.movie?.rating ?? 4.5)
  );
  const [moviePoster, setMoviePoster] = useState(
    initialPost?.movie?.poster ?? ""
  );
  const [movieDirector, setMovieDirector] = useState(
    initialPost?.movie?.rows.find((r) => r.key === "導演")?.val ?? ""
  );
  const [movieCast, setMovieCast] = useState(
    initialPost?.movie?.rows.find((r) => r.key === "主演")?.val ?? ""
  );
  const [movieInfo, setMovieInfo] = useState(
    initialPost?.movie?.rows.find((r) => r.key === "資訊")?.val ?? ""
  );

  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  function insertAtCursor(snippet: string) {
    const el = textareaRef.current;
    if (!el) {
      setBodyMd((prev) => `${prev}${prev ? "\n\n" : ""}${snippet}`);
      return;
    }
    const start = el.selectionStart ?? bodyMd.length;
    const end = el.selectionEnd ?? bodyMd.length;
    const before = bodyMd.slice(0, start);
    const after = bodyMd.slice(end);
    const next = `${before}${snippet}${after}`;
    setBodyMd(next);
    window.requestAnimationFrame(() => {
      el.focus();
      const pos = start + snippet.length;
      el.setSelectionRange(pos, pos);
    });
  }

  async function save(draft: boolean) {
    if (!title.trim()) {
      setError("請先輸入標題");
      return;
    }

    setSaving(true);
    setError("");
    setStatus("");

    const movie =
      cat === "movie"
        ? {
            rating: Number(movieRating) || 4,
            poster: moviePoster.trim() || undefined,
            rows: [
              ...(movieDirector.trim()
                ? [{ key: "導演", val: movieDirector.trim() }]
                : []),
              ...(movieCast.trim()
                ? [{ key: "主演", val: movieCast.trim() }]
                : []),
              ...(movieInfo.trim()
                ? [{ key: "資訊", val: movieInfo.trim() }]
                : []),
            ],
          }
        : null;

    try {
      const res = await fetch("/api/admin/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: id || undefined,
          cat,
          title,
          date,
          excerpt,
          cover: cover.trim() || undefined,
          movie,
          bodyMd,
          draft,
        }),
      });
      const data = (await res.json()) as { post?: PostRecord; error?: string };
      if (!res.ok || !data.post) {
        setError(data.error || "儲存失敗");
        return;
      }

      setId(data.post.id);
      setStatus(
        draft
          ? `已存成草稿（/${data.post.id}）`
          : `已發佈上線！網址：/journal/${data.post.id}`
      );
      if (!initialPost) {
        router.replace(`/admin/journal/${data.post.id}`);
      }
    } catch {
      setError("網路錯誤，請再試一次");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-[820px] px-5 pb-32 pt-24 sm:px-8">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/admin"
          className="text-sm text-ink-soft transition-colors hover:text-forest"
        >
          ← 回到後台
        </Link>
        {id && (
          <Link
            href={`/journal/${id}`}
            target="_blank"
            className="font-mono text-xs text-forest underline underline-offset-4"
          >
            /journal/{id} ↗
          </Link>
        )}
      </div>

      <h1 className="mt-4 text-2xl font-medium tracking-tight">
        {initialPost ? "編輯日誌" : "寫新日誌"}
      </h1>

      <div className="mt-6 space-y-5">
        {/* 分類 */}
        <div>
          <label className="mb-2 block text-xs font-medium text-ink-mute">
            分類
          </label>
          <div className="flex flex-wrap gap-2">
            {CATEGORY_ORDER.map((key) => {
              const c = CATEGORIES[key];
              const active = cat === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setCat(key)}
                  className={`rounded-[var(--radius-pill)] border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "border-transparent text-cream"
                      : "border-[color:var(--sc-line)] bg-paper text-ink-soft"
                  }`}
                  style={active ? { background: c.color } : undefined}
                >
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 標題與日期 */}
        <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink-mute">
              標題
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="輸入文章標題"
              className="w-full rounded-[var(--radius-sm)] border border-[color:var(--sc-line)] bg-paper px-3.5 py-2.5 text-base font-medium text-ink outline-none focus:border-forest"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink-mute">
              日期
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-[var(--radius-sm)] border border-[color:var(--sc-line)] bg-paper px-3 py-2.5 font-mono text-sm text-ink outline-none focus:border-forest"
            />
          </div>
        </div>

        {/* 簡介 */}
        <div>
          <label className="mb-1.5 block text-xs font-medium text-ink-mute">
            一句話簡介（顯示在列表頁與 LINE 分享預覽）
          </label>
          <input
            type="text"
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            placeholder="簡短寫一句這篇在記錄什麼（可留空）"
            className="w-full rounded-[var(--radius-sm)] border border-[color:var(--sc-line)] bg-paper px-3.5 py-2.5 text-sm text-ink outline-none focus:border-forest"
          />
        </div>

        {/* 封面圖 */}
        <div className="nordic-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-medium text-ink-soft">
              封面圖（選填）
            </span>
            <div className="flex items-center gap-2">
              <PhotoUploader
                folder="cover"
                label={cover ? "更換封面" : "上傳封面圖"}
                onUploaded={(imgs) => {
                  if (imgs[0]) setCover(imgs[0].publicUrl);
                }}
              />
              {cover && (
                <button
                  type="button"
                  onClick={() => setCover("")}
                  className="text-xs text-ink-mute hover:text-brick"
                >
                  移除
                </button>
              )}
            </div>
          </div>
          {cover && (
            <div className="mt-3 overflow-hidden rounded-[var(--radius-sm)] bg-cream-2">
              <img
                src={cover}
                alt="封面預覽"
                className="max-h-48 w-full object-cover"
              />
            </div>
          )}
        </div>

        {/* 電影心得專屬欄位 */}
        {cat === "movie" && (
          <div className="nordic-card space-y-4 p-4 sm:p-5">
            <p className="text-xs font-medium text-forest">電影資訊卡</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-ink-mute">
                  星等（0～5，可填 0.5）
                </label>
                <select
                  value={movieRating}
                  onChange={(e) => setMovieRating(e.target.value)}
                  className="w-full rounded-[var(--radius-sm)] border border-[color:var(--sc-line)] bg-cream px-3 py-2 font-mono text-sm text-ink"
                >
                  {["5", "4.5", "4", "3.5", "3", "2.5", "2", "1.5", "1"].map(
                    (r) => (
                      <option key={r} value={r}>
                        {r} / 5
                      </option>
                    )
                  )}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-ink-mute">導演</label>
                <input
                  type="text"
                  value={movieDirector}
                  onChange={(e) => setMovieDirector(e.target.value)}
                  placeholder="例：是枝裕和"
                  className="w-full rounded-[var(--radius-sm)] border border-[color:var(--sc-line)] bg-cream px-3 py-2 text-sm text-ink outline-none focus:border-forest"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-ink-mute">主演</label>
                <input
                  type="text"
                  value={movieCast}
                  onChange={(e) => setMovieCast(e.target.value)}
                  placeholder="例：役所廣司"
                  className="w-full rounded-[var(--radius-sm)] border border-[color:var(--sc-line)] bg-cream px-3 py-2 text-sm text-ink outline-none focus:border-forest"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-ink-mute">
                  年份／國家／片長
                </label>
                <input
                  type="text"
                  value={movieInfo}
                  onChange={(e) => setMovieInfo(e.target.value)}
                  placeholder="例：2026 · 日本 · 120 分鐘"
                  className="w-full rounded-[var(--radius-sm)] border border-[color:var(--sc-line)] bg-cream px-3 py-2 text-sm text-ink outline-none focus:border-forest"
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <PhotoUploader
                folder="cover"
                label={moviePoster ? "更換海報" : "上傳電影海報（選填）"}
                onUploaded={(imgs) => {
                  if (imgs[0]) setMoviePoster(imgs[0].publicUrl);
                }}
              />
              {moviePoster && (
                <button
                  type="button"
                  onClick={() => setMoviePoster("")}
                  className="text-xs text-ink-mute hover:text-brick"
                >
                  移除海報
                </button>
              )}
            </div>
          </div>
        )}

        {/* 內文編輯器＋批次傳圖 */}
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-medium text-ink-mute">
              文章內容（Markdown，連續貼兩張以上照片會自動雙欄並排）
            </label>
            <PhotoUploader
              multiple
              folder="journal"
              label="批次上傳旅遊照片（自動轉 WebP）"
              onUploaded={(imgs) => {
                const md = imgs
                  .map((img) => `![](${img.publicUrl})`)
                  .join("\n");
                insertAtCursor(`\n${md}\n\n`);
                const totalKb = imgs.reduce((s, x) => s + x.sizeKb, 0);
                setStatus(
                  `已插入 ${imgs.length} 張照片（合計約 ${totalKb} KB，已自動轉 WebP）`
                );
              }}
            />
          </div>

          {/* 手機快捷按鈕列 */}
          <div className="mb-2 flex flex-wrap gap-1.5">
            {[
              { label: "## 小標題", text: "\n## " },
              { label: "粗體", text: "**重點**" },
              { label: "引言", text: "\n> " },
              { label: "清單", text: "\n- " },
              { label: "程式碼", text: "\n```ts\n\n```\n" },
            ].map((btn) => (
              <button
                key={btn.label}
                type="button"
                onClick={() => insertAtCursor(btn.text)}
                className="rounded-md border border-[color:var(--sc-line)] bg-paper px-2.5 py-1 font-mono text-[11px] text-ink-soft hover:border-forest hover:text-forest"
              >
                {btn.label}
              </button>
            ))}
          </div>

          <textarea
            ref={textareaRef}
            value={bodyMd}
            onChange={(e) => setBodyMd(e.target.value)}
            rows={14}
            placeholder="想到什麼就寫在這裡，點上方「批次上傳旅遊照片」可以一次從相簿選 20 張照片自動插入..."
            className="w-full rounded-[var(--radius-md)] border border-[color:var(--sc-line)] bg-paper p-4 text-[15px] leading-7 text-ink outline-none focus:border-forest"
          />
        </div>

        {/* 狀態與儲存按鈕 */}
        {error && <p className="text-sm text-brick">{error}</p>}
        {status && <p className="text-sm font-medium text-forest">{status}</p>}

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => save(false)}
            className="rounded-[var(--radius-pill)] bg-forest px-6 py-3 text-sm font-medium text-cream shadow-[var(--shadow-soft)] disabled:opacity-60"
          >
            {saving ? "儲存中..." : "發佈上線"}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => save(true)}
            className="rounded-[var(--radius-pill)] border border-[color:var(--sc-line)] bg-paper px-6 py-3 text-sm font-medium text-ink transition-colors hover:border-forest hover:text-forest disabled:opacity-60"
          >
            存成草稿
          </button>
        </div>
      </div>
    </div>
  );
}
