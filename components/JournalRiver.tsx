"use client";

// 日誌列表頁：最新一篇置頂頭條 + 其餘多欄卡片，支援分類即時篩選

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  CATEGORIES,
  CATEGORY_ORDER,
  type CategoryKey,
  type Post,
  formatDate,
  readLabel,
  sortedPosts,
} from "@/lib/post-meta";
import { ArrowRight, CategoryIcon } from "@/components/JournalIcons";

type Filter = "all" | CategoryKey;

function tint(color: string, alpha = "1c") {
  return `${color}${alpha}`;
}

export default function JournalRiver({ posts }: { posts: Post[] }) {
  const [filter, setFilter] = useState<Filter>("all");

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    posts.forEach((p) => (c[p.cat] = (c[p.cat] ?? 0) + 1));
    return c;
  }, [posts]);

  const list = useMemo(() => {
    const filtered =
      filter === "all" ? posts : posts.filter((p) => p.cat === filter);
    return sortedPosts(filtered);
  }, [posts, filter]);

  const feat = list[0];
  const rest = list.slice(1);

  return (
    <div className="mx-auto max-w-[1160px] px-5 py-24 sm:px-10">
      <section>
        <h1 className="text-[clamp(32px,4.6vw,48px)] font-medium leading-[1.12] tracking-tight">
          日誌與技術筆記
        </h1>
        <p className="mt-4 max-w-xl text-base leading-8 text-ink-soft">
          技術踩雷、AI 實驗、開箱心得與生活隨手記。依時間排列，也可以直接用下方分類篩選。
        </p>
      </section>

      {posts.length === 0 ? (
        <div className="nordic-card mt-10 p-8 sm:p-10">
          <h2 className="text-lg font-medium tracking-tight text-ink">
            第一篇文章準備中
          </h2>
          <p className="mt-2 max-w-lg text-sm leading-7 text-ink-soft">
            目前還沒有公開發佈的日誌，之後會陸續放上系統開發筆記、AI 實驗與開箱紀錄。在那之前，可以先逛逛我排好的日本自由行攻略。
          </p>
          <Link
            href="/journey"
            className="mt-5 inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] bg-forest px-5 py-2.5 text-sm font-medium text-cream transition-transform hover:-translate-y-0.5"
          >
            逛日本行程
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <>
          {/* 分類篩選 */}
          <div className="mt-8 flex flex-wrap gap-2">
            <Chip active={filter === "all"} onClick={() => setFilter("all")}>
              全部
              <span className="ml-1.5 text-[11px] opacity-60">{posts.length}</span>
            </Chip>
            {CATEGORY_ORDER.map((key) => {
              const c = CATEGORIES[key];
              const active = filter === key;
              return (
                <Chip
                  key={key}
                  active={active}
                  color={c.color}
                  onClick={() => setFilter(active ? "all" : key)}
                >
                  <CategoryIcon
                    cat={key}
                    className="h-[13px] w-[13px]"
                    style={{ color: active ? undefined : c.color }}
                  />
                  {c.label}
                  <span className="ml-0.5 text-[11px] opacity-60">
                    {counts[key] ?? 0}
                  </span>
                </Chip>
              );
            })}
          </div>

          {!feat ? (
            <p className="mt-16 text-center text-sm text-ink-soft">
              這個分類目前還沒有文章。
            </p>
          ) : (
            <>
              <FeaturedCard post={feat} />
              {rest.length > 0 && (
                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {rest.map((p) => (
                    <GridCard key={p.slug} post={p} />
                  ))}
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}

function Chip({
  active,
  color,
  onClick,
  children,
}: {
  active: boolean;
  color?: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
        active
          ? "border-transparent text-cream"
          : "border-[color:var(--sc-line)] bg-paper text-ink-soft hover:text-ink"
      }`}
      style={active ? { background: color ?? "var(--sc-forest)" } : undefined}
    >
      {children}
    </button>
  );
}

function FeaturedCard({ post }: { post: Post }) {
  const c = CATEGORIES[post.cat];
  return (
    <Link
      href={`/journal/${post.slug}`}
      className="group nordic-card mt-7 block overflow-hidden transition-all hover:-translate-y-0.5 hover:border-forest/35"
    >
      {post.cover && (
        <div className="relative aspect-[21/9] w-full overflow-hidden bg-cream-2">
          <img
            src={post.cover}
            alt={post.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
          />
          <span
            className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] px-3 py-1 text-[11px] font-medium text-cream"
            style={{ background: c.color }}
          >
            <CategoryIcon cat={post.cat} className="h-[13px] w-[13px]" />
            {c.label}
          </span>
        </div>
      )}
      <div className="p-5 sm:p-6">
        {!post.cover && (
          <div className="mb-3">
            <span
              className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] px-3 py-1 text-xs font-medium"
              style={{ background: tint(c.color), color: c.color }}
            >
              <CategoryIcon cat={post.cat} className="h-[13px] w-[13px]" />
              {c.label}
            </span>
          </div>
        )}
        <h2 className="text-[clamp(20px,3vw,26px)] font-medium leading-[1.4] tracking-tight transition-colors group-hover:text-forest">
          {post.title}
        </h2>
        {post.excerpt && (
          <p className="mt-2 text-sm leading-7 text-ink-soft">{post.excerpt}</p>
        )}
        <div className="mt-4 flex items-center gap-2.5 text-xs text-ink-mute">
          <time>{formatDate(post.date)}</time>
          <span className="text-stone">·</span>
          <span>{readLabel(post)}</span>
          <span className="ml-auto inline-flex items-center gap-1.5 text-[13px] font-medium text-forest">
            繼續讀
            <ArrowRight className="h-[14px] w-[14px]" />
          </span>
        </div>
      </div>
    </Link>
  );
}

function GridCard({ post }: { post: Post }) {
  const c = CATEGORIES[post.cat];
  return (
    <Link
      href={`/journal/${post.slug}`}
      className="group nordic-card flex flex-col p-4 transition-all hover:-translate-y-0.5 hover:border-forest/35 sm:p-5"
    >
      <div className="mb-2 flex items-center gap-2">
        <span
          className="grid h-7 w-7 place-items-center rounded-[var(--radius-sm)]"
          style={{ background: tint(c.color), color: c.color }}
        >
          <CategoryIcon cat={post.cat} className="h-[14px] w-[14px]" />
        </span>
        <span className="text-[11px] font-semibold" style={{ color: c.color }}>
          {c.label}
        </span>
      </div>
      <h3 className="text-[15px] font-medium leading-[1.5] tracking-tight transition-colors group-hover:text-forest">
        {post.title}
      </h3>
      {post.excerpt && (
        <p className="mt-2 line-clamp-2 text-[13px] leading-6 text-ink-soft">
          {post.excerpt}
        </p>
      )}
      <div className="mt-auto flex items-center gap-2 pt-3.5 text-[11px] text-ink-mute">
        <time>{formatDate(post.date)}</time>
        <span className="text-stone">·</span>
        <span>{readLabel(post)}</span>
      </div>
    </Link>
  );
}
