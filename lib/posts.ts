// ── Journal Markdown 載入器（僅限 Server Component 使用） ─────
// 自動讀取 content/journal/*.md（略過 _templates/、_ 開頭、README.md、draft: true）。

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { marked, type Token, type Tokens } from "marked";
import {
  CATEGORIES,
  sortedPosts,
  type Block,
  type CategoryKey,
  type InlineNode,
  type MovieMeta,
  type Post,
} from "./post-meta";

export * from "./post-meta";

const JOURNAL_DIR = path.join(process.cwd(), "content", "journal");
const SHORT_ID_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

function deriveShortId(seed: string): string {
  const bytes = crypto.createHash("sha256").update(seed).digest();
  let out = "";
  for (let i = 0; i < 6; i += 1) {
    out += SHORT_ID_ALPHABET[bytes[i] % SHORT_ID_ALPHABET.length];
  }
  return out;
}

function normalizePostId(raw: unknown, fileBase: string): string {
  if (typeof raw === "string" || typeof raw === "number") {
    const cleaned = String(raw)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "");
    if (cleaned) return cleaned;
  }
  return deriveShortId(fileBase);
}

function isCategoryKey(v: unknown): v is CategoryKey {
  return typeof v === "string" && v in CATEGORIES;
}

function normalizeDate(v: unknown): string {
  if (v instanceof Date && !Number.isNaN(v.getTime())) {
    const y = v.getFullYear();
    const m = String(v.getMonth() + 1).padStart(2, "0");
    const d = String(v.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  if (typeof v === "string" && v.trim()) {
    return v.trim().slice(0, 10);
  }
  return "2026-01-01";
}

function estimateReadMinutes(markdown: string): number {
  const plain = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/[#>*`_\-[\]()]/g, " ");
  const cjk = (plain.match(/[\u4e00-\u9fff\u3400-\u4dbf]/g) ?? []).length;
  const words = plain
    .replace(/[\u4e00-\u9fff\u3400-\u4dbf]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const mins = Math.round(cjk / 350 + words / 200);
  return Math.max(1, mins);
}

function parseMovieMeta(raw: unknown): MovieMeta | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const m = raw as Record<string, unknown>;
  const rating = Number(m.rating);
  if (Number.isNaN(rating)) return undefined;

  const rows: { key: string; val: string }[] = [];
  if (Array.isArray(m.rows)) {
    for (const r of m.rows) {
      if (r && typeof r === "object" && "key" in r && "val" in r) {
        rows.push({ key: String(r.key), val: String(r.val) });
      }
    }
  } else {
    if (typeof m.director === "string" && m.director.trim()) {
      rows.push({ key: "導演", val: m.director.trim() });
    }
    if (typeof m.cast === "string" && m.cast.trim()) {
      rows.push({ key: "主演", val: m.cast.trim() });
    }
    if (typeof m.info === "string" && m.info.trim()) {
      rows.push({ key: "資訊", val: m.info.trim() });
    }
  }

  const poster =
    typeof m.poster === "string" && m.poster.trim() ? m.poster.trim() : undefined;

  return {
    rating: Math.max(0, Math.min(5, rating)),
    poster,
    rows,
  };
}

function toInlineNodes(tokens?: Token[]): InlineNode[] {
  if (!tokens || tokens.length === 0) return [];
  const out: InlineNode[] = [];

  for (const tok of tokens) {
    switch (tok.type) {
      case "text": {
        const t = tok as Tokens.Text;
        if (t.tokens && t.tokens.length > 0) {
          out.push(...toInlineNodes(t.tokens));
        } else if (t.text) {
          out.push({ type: "text", text: t.text });
        }
        break;
      }
      case "strong": {
        const t = tok as Tokens.Strong;
        out.push({ type: "strong", children: toInlineNodes(t.tokens) });
        break;
      }
      case "em": {
        const t = tok as Tokens.Em;
        out.push({ type: "em", children: toInlineNodes(t.tokens) });
        break;
      }
      case "del": {
        const t = tok as Tokens.Del;
        out.push({ type: "del", children: toInlineNodes(t.tokens) });
        break;
      }
      case "codespan": {
        const t = tok as Tokens.Codespan;
        out.push({ type: "codespan", text: t.text });
        break;
      }
      case "link": {
        const t = tok as Tokens.Link;
        out.push({
          type: "link",
          href: t.href,
          children: toInlineNodes(t.tokens),
        });
        break;
      }
      case "br": {
        out.push({ type: "br" });
        break;
      }
      case "escape": {
        const t = tok as Tokens.Escape;
        out.push({ type: "text", text: t.text });
        break;
      }
      default: {
        if ("text" in tok && typeof tok.text === "string" && tok.text) {
          out.push({ type: "text", text: tok.text });
        }
        break;
      }
    }
  }

  return out;
}

function makeHeadingId(text: string, used: Map<string, number>, fallbackIndex: number): string {
  const base = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .replace(/\s+/g, "-") || `section-${fallbackIndex}`;
  const count = used.get(base) ?? 0;
  used.set(base, count + 1);
  return count === 0 ? base : `${base}-${count + 1}`;
}

function parseMarkdownBlocks(markdown: string): Block[] {
  const tokens = marked.lexer(markdown);
  const blocks: Block[] = [];
  const usedIds = new Map<string, number>();
  let headingIdx = 0;

  for (const tok of tokens) {
    switch (tok.type) {
      case "heading": {
        const t = tok as Tokens.Heading;
        headingIdx += 1;
        const depth: 2 | 3 = t.depth <= 2 ? 2 : 3;
        blocks.push({
          type: "heading",
          depth,
          id: makeHeadingId(t.text, usedIds, headingIdx),
          text: t.text,
        });
        break;
      }
      case "paragraph": {
        const t = tok as Tokens.Paragraph;
        // 獨立一行圖片 → 轉成 figure 區塊
        if (t.tokens.length === 1 && t.tokens[0].type === "image") {
          const img = t.tokens[0] as Tokens.Image;
          blocks.push({
            type: "figure",
            src: img.href,
            alt: img.text || "",
            caption: img.title || img.text || undefined,
          });
        } else {
          blocks.push({
            type: "para",
            children: toInlineNodes(t.tokens),
          });
        }
        break;
      }
      case "list": {
        const t = tok as Tokens.List;
        const items = t.items.map((item) => toInlineNodes(item.tokens));
        blocks.push({
          type: "list",
          ordered: Boolean(t.ordered),
          items,
        });
        break;
      }
      case "code": {
        const t = tok as Tokens.Code;
        blocks.push({
          type: "code",
          lang: t.lang?.trim() || "text",
          code: t.text,
        });
        break;
      }
      case "blockquote": {
        const t = tok as Tokens.Blockquote;
        const inner = t.tokens.flatMap((child) => {
          if (child.type === "paragraph") {
            return toInlineNodes((child as Tokens.Paragraph).tokens);
          }
          if ("text" in child && typeof child.text === "string") {
            return [{ type: "text" as const, text: child.text }];
          }
          return [];
        });
        if (inner.length > 0) {
          blocks.push({ type: "quote", children: inner });
        }
        break;
      }
      case "hr": {
        blocks.push({ type: "hr" });
        break;
      }
      default:
        break;
    }
  }

  return blocks;
}

function readPostFile(fileName: string): Post | null {
  const fullPath = path.join(JOURNAL_DIR, fileName);
  const raw = fs.readFileSync(fullPath, "utf8");
  const { data, content } = matter(raw);

  if (data.draft === true) return null;

  const fileBase = fileName.replace(/\.mdx?$/i, "");
  const slug = normalizePostId(data.id, fileBase);
  const title = typeof data.title === "string" && data.title.trim() ? data.title.trim() : fileBase;
  const cat: CategoryKey = isCategoryKey(data.cat) ? data.cat : "diary";
  const excerpt = typeof data.excerpt === "string" ? data.excerpt.trim() : "";
  const lead =
    typeof data.lead === "string" && data.lead.trim() ? data.lead.trim() : excerpt;
  const cover =
    typeof data.cover === "string" && data.cover.trim() ? data.cover.trim() : undefined;
  const read =
    typeof data.read === "number" && data.read > 0
      ? Math.round(data.read)
      : estimateReadMinutes(content);

  return {
    slug,
    cat,
    title,
    date: normalizeDate(data.date),
    read,
    excerpt,
    lead,
    cover,
    movie: parseMovieMeta(data.movie),
    body: parseMarkdownBlocks(content),
  };
}

export function getAllPosts(): Post[] {
  if (!fs.existsSync(JOURNAL_DIR)) return [];
  const entries = fs.readdirSync(JOURNAL_DIR, { withFileTypes: true });
  const posts: Post[] = [];
  const usedSlugs = new Map<string, number>();

  for (const entry of entries) {
    if (!entry.isFile()) continue;
    if (entry.name.startsWith("_")) continue;
    if (entry.name.toLowerCase() === "readme.md") continue;
    if (!/\.mdx?$/i.test(entry.name)) continue;

    const post = readPostFile(entry.name);
    if (!post) continue;

    const seen = usedSlugs.get(post.slug) ?? 0;
    usedSlugs.set(post.slug, seen + 1);
    if (seen > 0) {
      post.slug = `${post.slug}-${seen + 1}`;
    }
    posts.push(post);
  }

  return sortedPosts(posts);
}

export function getPost(slug: string): Post | undefined {
  return getAllPosts().find((p) => p.slug === slug);
}

/** 上一篇（較新）／下一篇（較舊），以新到舊的順序為基準 */
export function getNeighbors(slug: string): { prev?: Post; next?: Post } {
  const list = getAllPosts();
  const i = list.findIndex((p) => p.slug === slug);
  if (i === -1) return {};
  return { prev: list[i - 1], next: list[i + 1] };
}
