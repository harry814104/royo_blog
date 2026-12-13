// ── Journal 共用型別與工具（Client / Server 皆可匯入） ──────

export type CategoryKey = "diary" | "web" | "ai" | "unbox" | "movie";

/** 分類設定：名稱與代表色 */
export const CATEGORIES: Record<CategoryKey, { label: string; color: string }> = {
  diary: { label: "日記", color: "#9c764a" },
  web: { label: "技術分享", color: "#3e574b" },
  ai: { label: "AI", color: "#45667a" },
  unbox: { label: "開箱", color: "#b06a4a" },
  movie: { label: "電影", color: "#6e6276" },
};

/** 分類在篩選列的顯示順序 */
export const CATEGORY_ORDER: CategoryKey[] = ["diary", "web", "ai", "unbox", "movie"];

// ── 行內元素（Markdown 解析後的純資料結構） ───────────────

export type InlineNode =
  | { type: "text"; text: string }
  | { type: "strong"; children: InlineNode[] }
  | { type: "em"; children: InlineNode[] }
  | { type: "del"; children: InlineNode[] }
  | { type: "codespan"; text: string }
  | { type: "link"; href: string; children: InlineNode[] }
  | { type: "br" };

// ── 內文區塊 ──────────────────────────────────────────────

export type Block =
  | { type: "heading"; depth: 2 | 3; id: string; text: string }
  | { type: "para"; children: InlineNode[] }
  | { type: "list"; ordered: boolean; items: InlineNode[][] }
  | { type: "code"; lang: string; code: string }
  | { type: "figure"; src: string; alt: string; caption?: string }
  | { type: "quote"; children: InlineNode[]; cite?: string }
  | { type: "hr" };

/** 電影主題專屬：海報＋星等卡的資料 */
export interface MovieMeta {
  /** 0–5，支援半顆 */
  rating: number;
  poster?: string;
  rows: { key: string; val: string }[];
}

export interface Post {
  slug: string;
  cat: CategoryKey;
  title: string;
  date: string; // ISO yyyy-mm-dd
  read: number; // 閱讀分鐘數
  excerpt: string; // 列表用一句話簡介
  lead: string; // 詳情頁標題下方的導言
  cover?: string; // 封面圖路徑（可省略）
  movie?: MovieMeta;
  body: Block[];
}

export function categoryOf(p: Post) {
  return CATEGORIES[p.cat];
}

/** 2026-01-18 → 2026.01.18 */
export function formatDate(iso: string): string {
  return iso.replace(/-/g, ".");
}

export function readLabel(p: Post): string {
  return `${p.read} 分鐘`;
}

/** 目錄：文章內文裡的所有 H2 標題 */
export function tocOf(p: Post): { id: string; text: string }[] {
  return p.body
    .filter(
      (b): b is Extract<Block, { type: "heading" }> =>
        b.type === "heading" && b.depth === 2
    )
    .map((h) => ({ id: h.id, text: h.text }));
}

/** 依日期新到舊排序 */
export function sortedPosts(list: Post[]): Post[] {
  return [...list].sort((a, b) => +new Date(b.date) - +new Date(a.date));
}
