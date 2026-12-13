// 共用 Markdown 解析器與短碼工具（Server-side）

import crypto from "node:crypto";
import { marked, type Token, type Tokens } from "marked";
import {
  CATEGORIES,
  type Block,
  type CategoryKey,
  type InlineNode,
  type MovieMeta,
} from "./post-meta";

const SHORT_ID_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

export function isCategoryKey(v: unknown): v is CategoryKey {
  return typeof v === "string" && v in CATEGORIES;
}

export function generateRandomShortId(length = 6): string {
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += SHORT_ID_ALPHABET[bytes[i] % SHORT_ID_ALPHABET.length];
  }
  return out;
}

export function deriveShortId(seed: string): string {
  const bytes = crypto.createHash("sha256").update(seed).digest();
  let out = "";
  for (let i = 0; i < 6; i += 1) {
    out += SHORT_ID_ALPHABET[bytes[i] % SHORT_ID_ALPHABET.length];
  }
  return out;
}

export function normalizePostId(raw: unknown, fallbackSeed?: string): string {
  if (typeof raw === "string" || typeof raw === "number") {
    const cleaned = String(raw)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "");
    if (cleaned) return cleaned;
  }
  return fallbackSeed ? deriveShortId(fallbackSeed) : generateRandomShortId(6);
}

export function normalizeDate(v: unknown): string {
  if (v instanceof Date && !Number.isNaN(v.getTime())) {
    const y = v.getFullYear();
    const m = String(v.getMonth() + 1).padStart(2, "0");
    const d = String(v.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  if (typeof v === "string" && v.trim()) {
    return v.trim().slice(0, 10);
  }
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
}

export function estimateReadMinutes(markdown: string): number {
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

export function parseMovieMeta(raw: unknown): MovieMeta | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const m = raw as Record<string, unknown>;
  const rating = Number(m.rating);
  if (Number.isNaN(rating)) return undefined;

  const rows: { key: string; val: string }[] = [];
  if (Array.isArray(m.rows)) {
    for (const r of m.rows) {
      if (r && typeof r === "object" && "key" in r && "val" in r) {
        const key = String(r.key).trim();
        const val = String(r.val).trim();
        if (key && val) rows.push({ key, val });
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

function makeHeadingId(
  text: string,
  used: Map<string, number>,
  fallbackIndex: number
): string {
  const base =
    text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s-]/gu, "")
      .trim()
      .replace(/\s+/g, "-") || `section-${fallbackIndex}`;
  const count = used.get(base) ?? 0;
  used.set(base, count + 1);
  return count === 0 ? base : `${base}-${count + 1}`;
}

export function parseMarkdownBlocks(markdown: string): Block[] {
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
        // 支援單行只有一張或多張圖片（例如連續貼圖中間只有空白/換行）
        const nonSpace = t.tokens.filter(
          (sub) => !(sub.type === "text" && !(sub as Tokens.Text).text.trim()) && sub.type !== "br"
        );
        if (nonSpace.length > 0 && nonSpace.every((sub) => sub.type === "image")) {
          for (const sub of nonSpace) {
            const img = sub as Tokens.Image;
            blocks.push({
              type: "figure",
              src: img.href,
              alt: img.text || "",
              caption: img.title || img.text || undefined,
            });
          }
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
