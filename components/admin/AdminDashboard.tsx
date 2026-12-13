"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CATEGORIES, formatDate } from "@/lib/post-meta";
import type { PostRecord } from "@/lib/posts";
import type { AdminJourneyRecord } from "@/lib/journeys-db";
import { dayCount, formatRange } from "@/lib/journeys";

interface EnvStatus {
  admin: boolean;
  supabase: boolean;
  r2: boolean;
}

export default function AdminDashboard({
  initialAuth,
  envStatus,
}: {
  initialAuth: boolean;
  envStatus: EnvStatus;
}) {
  const [authed, setAuthed] = useState(initialAuth);
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [tab, setTab] = useState<"posts" | "journeys">("posts");
  const [posts, setPosts] = useState<PostRecord[]>([]);
  const [journeys, setJourneys] = useState<AdminJourneyRecord[]>([]);
  const [loading, setLoading] = useState(initialAuth && envStatus.supabase);
  const [message, setMessage] = useState("");
  const [seeding, setSeeding] = useState(false);

  const fetchAll = useCallback(async () => {
    const [pRes, jRes] = await Promise.all([
      fetch("/api/admin/posts"),
      fetch("/api/admin/journeys"),
    ]);
    if (pRes.status === 401 || jRes.status === 401) {
      return { unauthorized: true as const };
    }
    const pData = pRes.ok
      ? ((await pRes.json()) as { posts: PostRecord[] })
      : { posts: [] };
    const jData = jRes.ok
      ? ((await jRes.json()) as { journeys: AdminJourneyRecord[] })
      : { journeys: [] };
    return {
      unauthorized: false as const,
      posts: pData.posts ?? [],
      journeys: jData.journeys ?? [],
    };
  }, []);

  const reloadData = useCallback(async () => {
    if (!envStatus.supabase) return;
    setLoading(true);
    setMessage("");
    try {
      const result = await fetchAll();
      if (result.unauthorized) {
        setAuthed(false);
      } else {
        setPosts(result.posts);
        setJourneys(result.journeys);
      }
    } catch {
      setMessage("載入資料失敗，請稍後再試。");
    } finally {
      setLoading(false);
    }
  }, [envStatus.supabase, fetchAll]);

  useEffect(() => {
    if (!authed || !envStatus.supabase) return;
    let cancelled = false;
    fetchAll()
      .then((result) => {
        if (cancelled) return;
        if (result.unauthorized) {
          setAuthed(false);
        } else {
          setPosts(result.posts);
          setJourneys(result.journeys);
        }
      })
      .catch(() => {
        if (!cancelled) setMessage("載入資料失敗，請稍後再試。");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authed, envStatus.supabase, fetchAll]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoggingIn(true);
    setAuthError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setAuthError(data.error || "登入失敗");
        return;
      }
      setPassword("");
      setAuthed(true);
    } catch {
      setAuthError("網路錯誤，請稍後再試");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/login", { method: "DELETE" });
    setAuthed(false);
  }

  async function handleDeletePost(id: string, title: string) {
    if (!window.confirm(`確定要刪除文章「${title}」嗎？`)) return;
    const res = await fetch(`/api/admin/posts/${id}`, { method: "DELETE" });
    if (res.ok) {
      setPosts((prev) => prev.filter((p) => p.id !== id));
    }
  }

  async function handleDeleteJourney(slug: string, name: string) {
    if (!window.confirm(`確定要刪除行程「${name}」嗎？`)) return;
    const res = await fetch(`/api/admin/journeys/${slug}`, { method: "DELETE" });
    if (res.ok) {
      setJourneys((prev) => prev.filter((j) => j.journey.slug !== slug));
    }
  }

  async function handleSeedJourneys() {
    setSeeding(true);
    setMessage("");
    try {
      const res = await fetch("/api/admin/journeys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "seed" }),
      });
      const data = (await res.json()) as { count?: number; error?: string };
      if (!res.ok) {
        setMessage(data.error || "匯入失敗");
      } else {
        setMessage(`已成功匯入 ${data.count ?? 0} 趟既有日本行程！`);
        await reloadData();
      }
    } finally {
      setSeeding(false);
    }
  }

  if (!authed) {
    return (
      <div className="mx-auto flex min-h-[75vh] max-w-[440px] flex-col justify-center px-6 py-28">
        <div className="nordic-card p-7">
          <h1 className="text-2xl font-medium tracking-tight text-ink">
            ROYO.LOG 後台
          </h1>
          <p className="mt-2 text-sm leading-6 text-ink-soft">
            輸入後台密碼即可從手機或電腦發佈日誌、電影心得與旅遊行程。
          </p>

          {!envStatus.admin && (
            <div className="mt-4 rounded-[var(--radius-sm)] bg-cream-2 p-3.5 text-xs leading-6 text-ink-soft">
              尚未設定 <code className="font-mono text-ink">ADMIN_PASSWORD</code>{" "}
              環境變數，請先在 <code className="font-mono text-ink">.env.local</code>{" "}
              或 Vercel 後台補齊。
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-password"
                className="mb-1.5 block text-xs font-medium text-ink-soft"
              >
                後台密碼
              </label>
              <input
                id="admin-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                placeholder="輸入 ADMIN_PASSWORD"
                required
                className="w-full rounded-[var(--radius-sm)] border border-[color:var(--sc-line)] bg-cream px-3.5 py-2.5 text-sm text-ink outline-none focus:border-forest"
              />
            </div>

            {authError && <p className="text-xs text-brick">{authError}</p>}

            <button
              type="submit"
              disabled={loggingIn || !envStatus.admin}
              className="w-full rounded-[var(--radius-pill)] bg-forest py-2.5 text-sm font-medium text-cream transition-opacity hover:opacity-95 disabled:opacity-50"
            >
              {loggingIn ? "登入中..." : "登入"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[960px] px-5 pb-28 pt-24 sm:px-8">
      {/* 標題與登出 */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-medium tracking-tight sm:text-3xl">
            內容管理後台
          </h1>
          <p className="mt-1 text-sm text-ink-soft">
            發佈後會即時更新前台，不用重新部署。
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="rounded-[var(--radius-pill)] border border-[color:var(--sc-line)] bg-paper px-4 py-2 text-xs text-ink-soft transition-colors hover:border-brick hover:text-brick"
        >
          登出
        </button>
      </div>

      {/* 環境狀態提醒 */}
      {(!envStatus.supabase || !envStatus.r2) && (
        <div className="mt-5 rounded-[var(--radius-md)] border border-[color:var(--sc-wood)] bg-paper p-4 text-xs leading-6 text-ink-soft">
          <p className="font-medium text-ink">環境變數尚未完全就緒：</p>
          <ul className="mt-1 list-disc pl-5">
            {!envStatus.supabase && (
              <li>
                缺少 <code className="font-mono">SUPABASE_URL</code> /{" "}
                <code className="font-mono">SUPABASE_SECRET_KEY</code>（無法儲存文章與行程）
              </li>
            )}
            {!envStatus.r2 && (
              <li>
                缺少 Cloudflare R2 設定（無法直接上傳照片）
              </li>
            )}
          </ul>
        </div>
      )}

      {/* 快速發文按鈕 */}
      <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <Link
          href="/admin/journal/new"
          className="flex items-center justify-center rounded-[var(--radius-md)] bg-forest px-4 py-3.5 text-sm font-medium text-cream shadow-[var(--shadow-soft)] transition-transform hover:-translate-y-0.5"
        >
          + 寫新日誌 / 遊記
        </Link>
        <Link
          href="/admin/journal/new?cat=movie"
          className="flex items-center justify-center rounded-[var(--radius-md)] border border-[color:var(--sc-line)] bg-paper px-4 py-3.5 text-sm font-medium text-ink transition-colors hover:border-forest hover:text-forest"
        >
          + 隨手 PO 電影心得
        </Link>
        <Link
          href="/admin/journey/new"
          className="flex items-center justify-center rounded-[var(--radius-md)] border border-[color:var(--sc-line)] bg-paper px-4 py-3.5 text-sm font-medium text-ink transition-colors hover:border-forest hover:text-forest"
        >
          + 新增旅遊行程
        </Link>
      </div>

      {/* 分頁切換 */}
      <div className="mt-8 flex items-center gap-2 border-b border-[color:var(--sc-line)] pb-3">
        <button
          type="button"
          onClick={() => setTab("posts")}
          className={`rounded-[var(--radius-pill)] px-4 py-1.5 text-sm font-medium transition-colors ${
            tab === "posts"
              ? "bg-forest text-cream"
              : "text-ink-soft hover:text-ink"
          }`}
        >
          日誌 ({posts.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("journeys")}
          className={`rounded-[var(--radius-pill)] px-4 py-1.5 text-sm font-medium transition-colors ${
            tab === "journeys"
              ? "bg-forest text-cream"
              : "text-ink-soft hover:text-ink"
          }`}
        >
          旅遊行程 ({journeys.length})
        </button>
      </div>

      {message && (
        <p className="mt-4 rounded-[var(--radius-sm)] bg-cream-2 px-4 py-2.5 text-xs text-ink">
          {message}
        </p>
      )}

      {/* 內容列表 */}
      {loading ? (
        <p className="mt-10 text-center text-sm text-ink-mute">載入中...</p>
      ) : tab === "posts" ? (
        <div className="mt-5 space-y-3">
          {posts.length === 0 ? (
            <div className="nordic-card p-7 text-center text-sm text-ink-soft">
              還沒有任何日誌文章，點上方「+ 寫新日誌 / 遊記」就能開始第一篇。
            </div>
          ) : (
            posts.map((post) => {
              const c = CATEGORIES[post.cat];
              return (
                <div
                  key={post.id}
                  className="nordic-card flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center sm:p-5"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`rounded-[var(--radius-pill)] px-2.5 py-0.5 text-[11px] font-medium ${
                          post.draft
                            ? "bg-cream-2 text-ink-mute"
                            : "bg-forest/15 text-forest"
                        }`}
                      >
                        {post.draft ? "草稿" : "已發佈"}
                      </span>
                      <span style={{ color: c.color }} className="font-medium">
                        {c.label}
                      </span>
                      <time className="font-mono text-ink-mute">
                        {formatDate(post.date)}
                      </time>
                      <span className="font-mono text-ink-mute">/{post.id}</span>
                    </div>
                    <h2 className="mt-1.5 truncate text-base font-medium text-ink">
                      {post.title}
                    </h2>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 text-xs">
                    <Link
                      href={`/admin/journal/${post.id}`}
                      className="rounded-[var(--radius-pill)] bg-cream-2 px-3.5 py-1.5 font-medium text-ink transition-colors hover:bg-forest hover:text-cream"
                    >
                      編輯
                    </Link>
                    {!post.draft && (
                      <Link
                        href={`/journal/${post.id}`}
                        target="_blank"
                        className="rounded-[var(--radius-pill)] border border-[color:var(--sc-line)] px-3 py-1.5 text-ink-soft hover:border-forest hover:text-forest"
                      >
                        檢視 ↗
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeletePost(post.id, post.title)}
                      className="rounded-[var(--radius-pill)] px-2.5 py-1.5 text-ink-mute transition-colors hover:text-brick"
                    >
                      刪除
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        <div className="mt-5 space-y-3">
          {journeys.length === 0 ? (
            <div className="nordic-card p-7 text-center">
              <p className="text-sm text-ink-soft">
                Supabase 的行程資料表目前是空的（前台仍會顯示本機預設的 3 趟日本行程）。
              </p>
              <button
                type="button"
                disabled={seeding}
                onClick={handleSeedJourneys}
                className="mt-4 rounded-[var(--radius-pill)] bg-forest px-5 py-2.5 text-xs font-medium text-cream disabled:opacity-60"
              >
                {seeding ? "匯入中..." : "一鍵匯入既有 3 趟日本行程到資料庫"}
              </button>
            </div>
          ) : (
            journeys.map(({ journey, draft }) => (
              <div
                key={journey.slug}
                className="nordic-card flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center sm:p-5"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`rounded-[var(--radius-pill)] px-2.5 py-0.5 text-[11px] font-medium ${
                        draft
                          ? "bg-cream-2 text-ink-mute"
                          : "bg-forest/15 text-forest"
                      }`}
                    >
                      {draft ? "草稿" : "已發佈"}
                    </span>
                    <span className="text-ink-mute">
                      {journey.place} · {dayCount(journey)} 天
                    </span>
                    <span className="font-mono text-ink-mute">
                      {formatRange(journey)}
                    </span>
                  </div>
                  <h2 className="mt-1.5 truncate text-base font-medium text-ink">
                    {journey.name}
                  </h2>
                </div>

                <div className="flex shrink-0 items-center gap-2 text-xs">
                  <Link
                    href={`/admin/journey/${journey.slug}`}
                    className="rounded-[var(--radius-pill)] bg-cream-2 px-3.5 py-1.5 font-medium text-ink transition-colors hover:bg-forest hover:text-cream"
                  >
                    編輯
                  </Link>
                  {!draft && (
                    <Link
                      href={`/journey/${journey.slug}`}
                      target="_blank"
                      className="rounded-[var(--radius-pill)] border border-[color:var(--sc-line)] px-3 py-1.5 text-ink-soft hover:border-forest hover:text-forest"
                    >
                      檢視 ↗
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteJourney(journey.slug, journey.name)}
                    className="rounded-[var(--radius-pill)] px-2.5 py-1.5 text-ink-mute transition-colors hover:text-brick"
                  >
                    刪除
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
