// ── Journal 資料層（Server-only） ─────────────────────────
// 若已設定 Supabase 環境變數 → 讀寫 Supabase `posts` 表（手機後台即時發佈）
// 若未設定 → 自動退回讀取本機 content/journal/*.md（確保無 env 也能正常 build）

import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import {
  estimateReadMinutes,
  generateRandomShortId,
  isCategoryKey,
  normalizeDate,
  normalizePostId,
  parseMarkdownBlocks,
  parseMovieMeta,
} from "./markdown";
import {
  sortedPosts,
  type CategoryKey,
  type MovieMeta,
  type Post,
} from "./post-meta";
import { getSupabaseAdmin, isSupabaseConfigured } from "./supabase";

export * from "./post-meta";

const JOURNAL_DIR = path.join(process.cwd(), "content", "journal");

export interface PostRecord {
  id: string;
  cat: CategoryKey;
  title: string;
  date: string;
  read: number;
  excerpt: string;
  lead: string;
  cover?: string;
  tags: string[];
  journeySlug?: string;
  movie?: MovieMeta;
  bodyMd: string;
  draft: boolean;
  updatedAt?: string;
}

interface DbPostRow {
  id: string;
  cat: string;
  title: string;
  date: string;
  read_mins: number;
  excerpt: string;
  lead: string;
  cover: string | null;
  tags: string[] | null;
  journey_slug: string | null;
  movie: unknown;
  body_md: string;
  draft: boolean;
  deleted_at?: string | null;
  updated_at?: string;
}

function rowToPost(row: DbPostRow): Post {
  const cat: CategoryKey = isCategoryKey(row.cat) ? row.cat : "diary";
  const excerpt = (row.excerpt ?? "").trim();
  const lead = (row.lead ?? "").trim() || excerpt;
  return {
    slug: row.id,
    cat,
    title: row.title || row.id,
    date: normalizeDate(row.date),
    read: row.read_mins > 0 ? row.read_mins : estimateReadMinutes(row.body_md ?? ""),
    excerpt,
    lead,
    cover: row.cover?.trim() || undefined,
    movie: parseMovieMeta(row.movie),
    body: parseMarkdownBlocks(row.body_md ?? ""),
  };
}

function rowToRecord(row: DbPostRow): PostRecord {
  const cat: CategoryKey = isCategoryKey(row.cat) ? row.cat : "diary";
  return {
    id: row.id,
    cat,
    title: row.title,
    date: normalizeDate(row.date),
    read: row.read_mins || 1,
    excerpt: row.excerpt ?? "",
    lead: row.lead ?? "",
    cover: row.cover?.trim() || undefined,
    tags: row.tags ?? [],
    journeySlug: row.journey_slug?.trim() || undefined,
    movie: parseMovieMeta(row.movie),
    bodyMd: row.body_md ?? "",
    draft: Boolean(row.draft),
    updatedAt: row.updated_at,
  };
}

// ── 本機 Markdown 備援讀取 ────────────────────────────────

function readLocalPostFile(fileName: string, includeDrafts: boolean): Post | null {
  const fullPath = path.join(JOURNAL_DIR, fileName);
  const raw = fs.readFileSync(fullPath, "utf8");
  const { data, content } = matter(raw);

  if (!includeDrafts && data.draft === true) return null;

  const fileBase = fileName.replace(/\.mdx?$/i, "");
  const slug = normalizePostId(data.id, fileBase);
  const title =
    typeof data.title === "string" && data.title.trim()
      ? data.title.trim()
      : fileBase;
  const cat: CategoryKey = isCategoryKey(data.cat) ? data.cat : "diary";
  const excerpt = typeof data.excerpt === "string" ? data.excerpt.trim() : "";
  const lead =
    typeof data.lead === "string" && data.lead.trim() ? data.lead.trim() : excerpt;
  const cover =
    typeof data.cover === "string" && data.cover.trim()
      ? data.cover.trim()
      : undefined;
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

function getLocalPosts(includeDrafts: boolean): Post[] {
  if (!fs.existsSync(JOURNAL_DIR)) return [];
  const entries = fs.readdirSync(JOURNAL_DIR, { withFileTypes: true });
  const posts: Post[] = [];
  const usedSlugs = new Map<string, number>();

  for (const entry of entries) {
    if (!entry.isFile()) continue;
    if (entry.name.startsWith("_")) continue;
    if (entry.name.toLowerCase() === "readme.md") continue;
    if (!/\.mdx?$/i.test(entry.name)) continue;

    const post = readLocalPostFile(entry.name, includeDrafts);
    if (!post) continue;

    const seen = usedSlugs.get(post.slug) ?? 0;
    usedSlugs.set(post.slug, seen + 1);
    if (seen > 0) post.slug = `${post.slug}-${seen + 1}`;
    posts.push(post);
  }

  return sortedPosts(posts);
}

// ── 前台查詢 API ──────────────────────────────────────────

export async function getAllPosts(
  opts: { includeDrafts?: boolean } = {}
): Promise<Post[]> {
  const includeDrafts = Boolean(opts.includeDrafts);

  if (isSupabaseConfigured()) {
    try {
      const supabase = getSupabaseAdmin();
      let query = supabase
        .from("tb_posts")
        .select("*")
        .is("deleted_at", null)
        .order("date", { ascending: false })
        .order("created_at", { ascending: false });

      if (!includeDrafts) {
        query = query.eq("draft", false);
      }

      const { data, error } = await query;
      if (error) {
        console.error("[posts] Supabase query error:", error.message);
        return getLocalPosts(includeDrafts);
      }
      return (data as DbPostRow[]).map(rowToPost);
    } catch (err) {
      console.error("[posts] Supabase fetch failed:", err);
      return getLocalPosts(includeDrafts);
    }
  }

  return getLocalPosts(includeDrafts);
}

export async function getPost(
  slug: string,
  opts: { includeDrafts?: boolean } = {}
): Promise<Post | undefined> {
  const includeDrafts = Boolean(opts.includeDrafts);

  if (isSupabaseConfigured()) {
    try {
      const supabase = getSupabaseAdmin();
      let query = supabase
        .from("tb_posts")
        .select("*")
        .eq("id", slug)
        .is("deleted_at", null);
      if (!includeDrafts) {
        query = query.eq("draft", false);
      }
      const { data, error } = await query.maybeSingle();
      if (error) {
        console.error("[posts] getPost error:", error.message);
      } else if (data) {
        return rowToPost(data as DbPostRow);
      }
    } catch (err) {
      console.error("[posts] getPost failed:", err);
    }
  }

  const list = getLocalPosts(includeDrafts);
  return list.find((p) => p.slug === slug);
}

/** 上一篇（較新）／下一篇（較舊），以新到舊的順序為基準 */
export async function getNeighbors(
  slug: string
): Promise<{ prev?: Post; next?: Post }> {
  const list = await getAllPosts();
  const i = list.findIndex((p) => p.slug === slug);
  if (i === -1) return {};
  return { prev: list[i - 1], next: list[i + 1] };
}

// ── 後台管理 CRUD（僅限已驗證之 Admin API 呼叫） ──────────

export async function listAdminPosts(): Promise<PostRecord[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("tb_posts")
    .select("*")
    .is("deleted_at", null)
    .order("date", { ascending: false })
    .order("updated_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data as DbPostRow[]).map(rowToRecord);
}

export async function getAdminPost(id: string): Promise<PostRecord | null> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("tb_posts")
    .select("*")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data ? rowToRecord(data as DbPostRow) : null;
}

export interface UpsertPostInput {
  id?: string;
  cat: CategoryKey;
  title: string;
  date: string;
  excerpt: string;
  lead?: string;
  cover?: string;
  tags?: string[];
  journeySlug?: string | null;
  movie?: MovieMeta | null;
  bodyMd: string;
  draft: boolean;
}

async function allocateUniqueShortId(): Promise<string> {
  const supabase = getSupabaseAdmin();
  for (let i = 0; i < 20; i += 1) {
    const candidate = generateRandomShortId(6);
    const { data } = await supabase
      .from("tb_posts")
      .select("id")
      .eq("id", candidate)
      .maybeSingle();
    if (!data) return candidate;
  }
  return generateRandomShortId(8);
}

export async function upsertPost(input: UpsertPostInput): Promise<PostRecord> {
  const supabase = getSupabaseAdmin();
  const cleanedId = input.id
    ?.trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "");
  const id = cleanedId || (await allocateUniqueShortId());
  const cat: CategoryKey = isCategoryKey(input.cat) ? input.cat : "diary";
  const bodyMd = input.bodyMd ?? "";
  const excerpt = (input.excerpt ?? "").trim();
  const lead = (input.lead ?? "").trim() || excerpt;
  const movie =
    cat === "movie" && input.movie ? parseMovieMeta(input.movie) ?? null : null;

  const row = {
    id,
    cat,
    title: input.title.trim(),
    date: normalizeDate(input.date),
    read_mins: estimateReadMinutes(bodyMd),
    excerpt,
    lead,
    cover: input.cover?.trim() || null,
    tags: input.tags ?? [],
    journey_slug: input.journeySlug?.trim() || null,
    movie,
    body_md: bodyMd,
    draft: Boolean(input.draft),
    deleted_at: null,
  };

  const { data, error } = await supabase
    .from("tb_posts")
    .upsert(row, { onConflict: "id" })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return rowToRecord(data as DbPostRow);
}

export async function deletePost(id: string): Promise<void> {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase
    .from("tb_posts")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw new Error(error.message);
}
