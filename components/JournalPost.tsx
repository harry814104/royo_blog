"use client";

// 日誌內頁：左側目錄 + 右側 Markdown 內文流（支援雙欄畫廊與點圖放大 Lightbox）+ 上下篇 + 聯絡資訊

import { Fragment, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CATEGORIES,
  type Block,
  type InlineNode,
  type Post,
  formatDate,
  tocOf,
} from "@/lib/post-meta";
import {
  ArrowLeft,
  ArrowRight,
  CategoryIcon,
  Check,
  Clock,
  Copy,
  Stars,
} from "@/components/JournalIcons";

function tint(color: string, alpha = "1c") {
  return `${color}${alpha}`;
}

type FigureBlock = Extract<Block, { type: "figure" }>;
type RenderItem =
  | { kind: "block"; block: Block }
  | { kind: "gallery"; figures: Array<{ figure: FigureBlock; photoIdx: number }> };

export default function JournalPost({
  post,
  prev,
  next,
}: {
  post: Post;
  prev?: Post;
  next?: Post;
}) {
  const c = CATEGORIES[post.cat];
  const toc = useMemo(() => tocOf(post), [post]);
  const [activeId, setActiveId] = useState<string>(toc[0]?.id ?? "");
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  // 將連續兩張以上的圖片自動組成並排畫廊，並收集全篇照片供 Lightbox 切換
  const { items, photos } = useMemo(() => {
    const allPhotos: FigureBlock[] = [];
    const grouped: RenderItem[] = [];
    let i = 0;

    while (i < post.body.length) {
      const current = post.body[i];
      if (current.type === "figure") {
        const run: Array<{ figure: FigureBlock; photoIdx: number }> = [];
        while (i < post.body.length && post.body[i].type === "figure") {
          const fig = post.body[i] as FigureBlock;
          const photoIdx = allPhotos.length;
          allPhotos.push(fig);
          run.push({ figure: fig, photoIdx });
          i += 1;
        }
        grouped.push({ kind: "gallery", figures: run });
      } else {
        grouped.push({ kind: "block", block: current });
        i += 1;
      }
    }

    return { items: grouped, photos: allPhotos };
  }, [post.body]);

  // 目錄高亮（scrollspy）
  useEffect(() => {
    if (toc.length === 0) return;
    const onScroll = () => {
      let cur = toc[0]?.id ?? "";
      for (const { id } of toc) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= 120) cur = id;
      }
      setActiveId(cur);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [toc]);

  // Lightbox 鍵盤操作（Esc / 左右箭頭）
  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxIdx(null);
      else if (e.key === "ArrowLeft") {
        setLightboxIdx((cur) =>
          cur === null ? null : (cur - 1 + photos.length) % photos.length
        );
      } else if (e.key === "ArrowRight") {
        setLightboxIdx((cur) =>
          cur === null ? null : (cur + 1) % photos.length
        );
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxIdx, photos.length]);

  return (
    <div className="pb-28">
      <div className="mx-auto grid max-w-[1040px] gap-0 px-5 pb-10 pt-24 sm:px-8 lg:grid-cols-[212px_minmax(0,724px)] lg:gap-[52px]">
        {/* ── 左側：目錄 ── */}
        <aside className="hidden self-start lg:sticky lg:top-24 lg:block">
          <Link
            href="/journal"
            className="mb-8 inline-block text-sm text-ink-soft transition-colors hover:text-forest"
          >
            ← 所有日誌
          </Link>
          {toc.length > 0 && (
            <>
              <p className="overline mb-3.5">目錄</p>
              <nav className="flex flex-col border-l border-[color:var(--sc-line)]">
                {toc.map((h) => (
                  <a
                    key={h.id}
                    href={`#${h.id}`}
                    className={`-ml-px border-l-2 py-[7px] pl-4 text-[13px] leading-6 transition-colors ${
                      activeId === h.id
                        ? "border-forest font-medium text-forest"
                        : "border-transparent text-ink-mute hover:text-ink"
                    }`}
                  >
                    {h.text}
                  </a>
                ))}
              </nav>
            </>
          )}
          <div className="mt-6 flex items-center gap-2 text-[11px] text-ink-mute">
            <Clock className="h-[13px] w-[13px]" />
            <span>閱讀約 {post.read} 分鐘</span>
          </div>
        </aside>

        {/* ── 右側：文章本體 ── */}
        <article className="min-w-0">
          <Link
            href="/journal"
            className="mb-5 inline-block text-sm text-ink-soft transition-colors hover:text-forest lg:hidden"
          >
            ← 所有日誌
          </Link>

          {/* 標題區 */}
          <div className="mb-3.5 flex items-center gap-2.5">
            <span
              className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] px-3 py-1 text-xs font-semibold"
              style={{ background: tint(c.color), color: c.color }}
            >
              <CategoryIcon cat={post.cat} className="h-[13px] w-[13px]" />
              {c.label}
            </span>
            <time className="text-xs text-ink-mute">{formatDate(post.date)}</time>
          </div>
          <h1 className="text-[clamp(28px,4.4vw,42px)] font-medium leading-[1.25] tracking-tight">
            {post.title}
          </h1>
          {post.lead && (
            <p className="mt-4 text-base leading-8 text-ink-soft">{post.lead}</p>
          )}

          {/* 封面圖（若有設定） */}
          {post.cover && (
            <div className="mt-7 overflow-hidden rounded-[var(--radius-md)] border border-[color:var(--sc-line)] bg-cream-2">
              <img
                src={post.cover}
                alt={post.title}
                decoding="async"
                className="max-h-[460px] w-full object-cover"
              />
            </div>
          )}

          {/* 電影主題：海報＋星等卡 */}
          {post.movie && <MovieCard movie={post.movie} title={post.title} />}

          {/* 內文流 */}
          <div className="mt-4">
            {items.map((item, idx) =>
              item.kind === "gallery" ? (
                <PhotoGallery
                  key={idx}
                  figures={item.figures}
                  onOpen={setLightboxIdx}
                />
              ) : (
                <BlockView key={idx} block={item.block} accent={c.color} />
              )
            )}
          </div>

          {/* 上一篇 / 下一篇 */}
          {(prev || next) && <Pager prev={prev} next={next} />}

          {/* 交流聯絡區 */}
          <ContactNote />
        </article>
      </div>

      {/* 點圖放大 Lightbox */}
      {lightboxIdx !== null && photos[lightboxIdx] && (
        <Lightbox
          photos={photos}
          index={lightboxIdx}
          onClose={() => setLightboxIdx(null)}
          onChange={setLightboxIdx}
        />
      )}
    </div>
  );
}

function PhotoGallery({
  figures,
  onOpen,
}: {
  figures: Array<{ figure: FigureBlock; photoIdx: number }>;
  onOpen: (idx: number) => void;
}) {
  if (figures.length === 1) {
    const { figure, photoIdx } = figures[0];
    return (
      <figure className="mt-6">
        <button
          type="button"
          onClick={() => onOpen(photoIdx)}
          className="block w-full cursor-zoom-in overflow-hidden rounded-[14px] border border-[color:var(--sc-line)] bg-cream-2"
        >
          <img
            src={figure.src}
            alt={figure.alt}
            loading="lazy"
            decoding="async"
            className="h-auto w-full object-cover transition-transform duration-300 hover:scale-[1.01]"
          />
        </button>
        {figure.caption && (
          <figcaption className="mt-2 text-center text-xs text-ink-mute">
            {figure.caption}
          </figcaption>
        )}
      </figure>
    );
  }

  return (
    <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
      {figures.map(({ figure, photoIdx }) => (
        <figure key={photoIdx} className="flex flex-col">
          <button
            type="button"
            onClick={() => onOpen(photoIdx)}
            className="block aspect-[4/3] w-full cursor-zoom-in overflow-hidden rounded-[12px] border border-[color:var(--sc-line)] bg-cream-2"
          >
            <img
              src={figure.src}
              alt={figure.alt}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.02]"
            />
          </button>
          {figure.caption && (
            <figcaption className="mt-1.5 text-center text-xs text-ink-mute">
              {figure.caption}
            </figcaption>
          )}
        </figure>
      ))}
    </div>
  );
}

function Lightbox({
  photos,
  index,
  onClose,
  onChange,
}: {
  photos: FigureBlock[];
  index: number;
  onClose: () => void;
  onChange: (next: number) => void;
}) {
  const current = photos[index];
  const hasMany = photos.length > 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="照片檢視"
      onClick={onClose}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/90 p-4 backdrop-blur-sm sm:p-8"
    >
      <div className="absolute right-4 top-4 flex items-center gap-3">
        {hasMany && (
          <span className="font-mono text-xs text-white/75">
            {index + 1} / {photos.length}
          </span>
        )}
        <button
          type="button"
          onClick={onClose}
          className="rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/25"
        >
          關閉
        </button>
      </div>

      {hasMany && (
        <>
          <button
            type="button"
            aria-label="上一張"
            onClick={(e) => {
              e.stopPropagation();
              onChange((index - 1 + photos.length) % photos.length);
            }}
            className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/15 p-2.5 text-white transition-colors hover:bg-white/25 sm:left-6"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="下一張"
            onClick={(e) => {
              e.stopPropagation();
              onChange((index + 1) % photos.length);
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/15 p-2.5 text-white transition-colors hover:bg-white/25 sm:right-6"
          >
            <ArrowRight className="h-5 w-5" />
          </button>
        </>
      )}

      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[85vh] max-w-[92vw] flex-col items-center"
      >
        <img
          src={current.src}
          alt={current.alt}
          className="max-h-[78vh] max-w-full rounded-lg object-contain"
        />
        {current.caption && (
          <p className="mt-3 text-center text-xs text-white/80">
            {current.caption}
          </p>
        )}
      </div>
    </div>
  );
}

function InlineView({ nodes }: { nodes: InlineNode[] }) {
  return (
    <>
      {nodes.map((node, i) => {
        switch (node.type) {
          case "text":
            return <Fragment key={i}>{node.text}</Fragment>;
          case "strong":
            return (
              <strong key={i} className="font-semibold text-ink">
                <InlineView nodes={node.children} />
              </strong>
            );
          case "em":
            return (
              <em key={i} className="italic">
                <InlineView nodes={node.children} />
              </em>
            );
          case "del":
            return (
              <del key={i} className="opacity-70">
                <InlineView nodes={node.children} />
              </del>
            );
          case "codespan":
            return (
              <code
                key={i}
                className="rounded-[5px] bg-cream-2 px-1.5 py-0.5 font-mono text-[0.88em] text-ink"
              >
                {node.text}
              </code>
            );
          case "link": {
            const external = /^https?:\/\//i.test(node.href);
            return (
              <a
                key={i}
                href={node.href}
                target={external ? "_blank" : undefined}
                rel={external ? "noopener noreferrer" : undefined}
                className="text-forest underline decoration-[color:var(--sc-wood)] underline-offset-4 transition-colors hover:text-wood-dark"
              >
                <InlineView nodes={node.children} />
              </a>
            );
          }
          case "br":
            return <br key={i} />;
        }
      })}
    </>
  );
}

function BlockView({ block, accent }: { block: Block; accent: string }) {
  switch (block.type) {
    case "heading":
      if (block.depth === 3) {
        return (
          <h3
            id={block.id}
            className="mt-7 scroll-mt-24 text-lg font-medium leading-[1.45] tracking-tight text-ink"
          >
            {block.text}
          </h3>
        );
      }
      return (
        <h2
          id={block.id}
          className="mt-10 scroll-mt-24 text-[22px] font-medium leading-[1.4] tracking-tight text-ink"
        >
          {block.text}
        </h2>
      );
    case "para":
      return (
        <p className="mt-4 text-base leading-[1.95] text-ink-soft">
          <InlineView nodes={block.children} />
        </p>
      );
    case "list": {
      const Tag = block.ordered ? "ol" : "ul";
      return (
        <Tag
          className={`mt-4 space-y-2 pl-6 text-base leading-[1.85] text-ink-soft ${
            block.ordered ? "list-decimal" : "list-disc"
          }`}
        >
          {block.items.map((item, idx) => (
            <li key={idx}>
              <InlineView nodes={item} />
            </li>
          ))}
        </Tag>
      );
    }
    case "code":
      return <CodeBlock lang={block.lang} code={block.code} />;
    case "figure":
      return null;
    case "quote":
      return (
        <blockquote
          className="mt-7 border-l-[3px] py-1 pl-[22px]"
          style={{ borderColor: accent }}
        >
          <p className="text-[18px] leading-[1.75] text-ink">
            <InlineView nodes={block.children} />
          </p>
          {block.cite && (
            <cite className="mt-2 block text-[13px] not-italic text-ink-mute">
              {block.cite}
            </cite>
          )}
        </blockquote>
      );
    case "hr":
      return <hr className="my-8 border-[color:var(--sc-line)]" />;
  }
}

function CodeBlock({ lang, code }: { lang: string; code: string }) {
  const [copied, setCopied] = useState(false);

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore */
    }
  }

  return (
    <div
      className="mt-5 overflow-hidden rounded-[13px] border"
      style={{ background: "#1b2024", borderColor: "rgba(245,240,230,.08)" }}
    >
      <div
        className="flex items-center justify-between gap-2 border-b px-3.5 py-2.5"
        style={{ borderColor: "rgba(245,240,230,.07)" }}
      >
        <div className="flex items-center gap-2">
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ background: "var(--sc-wood)" }}
          />
          <span className="font-mono text-[11px] tracking-wide text-[#9c968a]">
            {lang}
          </span>
        </div>
        <button
          type="button"
          onClick={onCopy}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-mono text-[11px] text-[#b8b1a3] transition-colors hover:bg-white/10 hover:text-[#f5f0e6]"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5" />
              已複製
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              複製
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto px-[18px] py-4">
        <code className="font-mono text-[13px] leading-[1.75] text-[#e1dacb]">
          {code}
        </code>
      </pre>
    </div>
  );
}

function MovieCard({
  movie,
  title,
}: {
  movie: NonNullable<Post["movie"]>;
  title: string;
}) {
  return (
    <div className="nordic-card mt-7 flex gap-5 p-5">
      {movie.poster && (
        <div className="aspect-[2/3] w-28 shrink-0 overflow-hidden rounded-[10px] border border-[color:var(--sc-line)] bg-cream-2">
          <img
            src={movie.poster}
            alt={title}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col justify-center">
        <div className="flex items-center gap-2">
          <Stars rating={movie.rating} />
          <span className="ml-2 text-[22px] font-bold tracking-tight">
            {movie.rating}
          </span>
          <span className="text-xs text-ink-mute">/ 5</span>
        </div>
        {movie.rows.length > 0 && (
          <div className="mt-3.5 flex flex-col gap-1.5">
            {movie.rows.map((r) => (
              <div key={r.key} className="flex gap-2.5 text-[13px]">
                <span className="w-12 shrink-0 text-ink-mute">{r.key}</span>
                <span className="text-ink-soft">{r.val}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Pager({ prev, next }: { prev?: Post; next?: Post }) {
  return (
    <nav className="mt-12 grid grid-cols-1 gap-3.5 border-t border-[color:var(--sc-line)] pt-7 sm:grid-cols-2">
      {prev ? (
        <Link
          href={`/journal/${prev.slug}`}
          className="nordic-card flex flex-col gap-1.5 p-4 transition-colors hover:border-forest/40"
        >
          <span className="flex items-center gap-1.5 text-[11px] text-ink-mute">
            <ArrowLeft className="h-[13px] w-[13px]" />
            上一篇 · {CATEGORIES[prev.cat].label}
          </span>
          <span className="text-sm font-medium leading-[1.5]">{prev.title}</span>
        </Link>
      ) : (
        <span className="hidden sm:block" />
      )}
      {next ? (
        <Link
          href={`/journal/${next.slug}`}
          className="nordic-card flex flex-col items-end gap-1.5 p-4 text-right transition-colors hover:border-forest/40"
        >
          <span className="flex items-center gap-1.5 text-[11px] text-ink-mute">
            下一篇 · {CATEGORIES[next.cat].label}
            <ArrowRight className="h-[13px] w-[13px]" />
          </span>
          <span className="text-sm font-medium leading-[1.5]">{next.title}</span>
        </Link>
      ) : (
        <span className="hidden sm:block" />
      )}
    </nav>
  );
}

function ContactNote() {
  return (
    <section className="nordic-card mt-12 p-6">
      <h2 className="text-base font-medium text-ink">有想法或問題想聊？</h2>
      <p className="mt-1.5 text-sm leading-7 text-ink-soft">
        站上目前沒有開留言板，如果對這篇文章有補充、發現哪裡寫錯，或單純想聊聊，直接到 Instagram 密我或寄信都可以。
      </p>
      <div className="mt-4 flex flex-wrap gap-4 text-sm">
        <a
          href="https://www.instagram.com/egoistroyo/"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-forest underline decoration-[color:var(--sc-wood)] underline-offset-4 transition-colors hover:text-wood-dark"
        >
          Instagram (@egoistroyo) ↗
        </a>
        <a
          href="mailto:egoistroyo@gmail.com"
          className="text-ink-soft transition-colors hover:text-forest"
        >
          egoistroyo@gmail.com
        </a>
      </div>
    </section>
  );
}
