// ── Journey 資料庫存取層（Server-only） ────────────────────
// 保留 lib/journeys.ts 純前端相容（型別＋工具＋預設行程），
// 這裡負責讀寫 Supabase `journeys` 表；若未設定或尚未匯入，自動退回本機預設行程。

import {
  JOURNEYS as LOCAL_JOURNEYS,
  type BudgetRow,
  type Hotel,
  type Journey,
  type JourneyDay,
  type JourneyScope,
  type Tip,
} from "./journeys";
import { getSupabaseAdmin, isSupabaseConfigured } from "./supabase";

interface JourneyPayload {
  highlights?: Array<{ label: string; value: string }>;
  days?: JourneyDay[];
  hotels?: Hotel[];
  budget?: BudgetRow[];
  budgetNote?: string;
  tips?: Tip[];
}

interface DbJourneyRow {
  slug: string;
  name: string;
  place: string;
  scope: string;
  start_date: string;
  end_date: string;
  tone: string;
  cover: string | null;
  excerpt: string;
  tags: string[] | null;
  data: JourneyPayload | null;
  draft: boolean;
  updated_at?: string;
}

export interface AdminJourneyRecord {
  journey: Journey;
  draft: boolean;
  updatedAt?: string;
}

function rowToJourney(row: DbJourneyRow): Journey {
  const payload = row.data ?? {};
  const scope: JourneyScope = row.scope === "domestic" ? "domestic" : "overseas";
  const tone: Journey["tone"] =
    row.tone === "wood" || row.tone === "deep" ? row.tone : "forest";

  return {
    slug: row.slug,
    name: row.name,
    place: row.place,
    scope,
    startDate: String(row.start_date).slice(0, 10),
    endDate: String(row.end_date).slice(0, 10),
    tone,
    cover: row.cover?.trim() || undefined,
    excerpt: row.excerpt ?? "",
    tags: row.tags && row.tags.length > 0 ? row.tags : undefined,
    highlights: payload.highlights,
    days: payload.days,
    hotels: payload.hotels,
    budget: payload.budget,
    budgetNote: payload.budgetNote,
    tips: payload.tips,
  };
}

function journeyToRow(journey: Journey, draft: boolean) {
  const payload: JourneyPayload = {
    highlights: journey.highlights,
    days: journey.days,
    hotels: journey.hotels,
    budget: journey.budget,
    budgetNote: journey.budgetNote,
    tips: journey.tips,
  };

  return {
    slug: journey.slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "-"),
    name: journey.name.trim(),
    place: journey.place.trim(),
    scope: journey.scope === "domestic" ? "domestic" : "overseas",
    start_date: journey.startDate.slice(0, 10),
    end_date: journey.endDate.slice(0, 10),
    tone:
      journey.tone === "wood" || journey.tone === "deep"
        ? journey.tone
        : "forest",
    cover: journey.cover?.trim() || null,
    excerpt: (journey.excerpt ?? "").trim(),
    tags: journey.tags ?? [],
    data: payload,
    draft: Boolean(draft),
    deleted_at: null,
  };
}

// ── 前台查詢 API ──────────────────────────────────────────

export async function getAllJourneys(
  opts: { includeDrafts?: boolean } = {}
): Promise<Journey[]> {
  const includeDrafts = Boolean(opts.includeDrafts);

  if (isSupabaseConfigured()) {
    try {
      const supabase = getSupabaseAdmin();
      let query = supabase
        .from("tb_journeys")
        .select("*")
        .is("deleted_at", null)
        .order("start_date", { ascending: false });

      if (!includeDrafts) {
        query = query.eq("draft", false);
      }

      const { data, error } = await query;
      if (error) {
        console.error("[journeys] Supabase query error:", error.message);
        return LOCAL_JOURNEYS;
      }

      const rows = (data ?? []) as DbJourneyRow[];
      if (rows.length > 0) {
        return rows.map(rowToJourney);
      }
      // 若資料表還是空的，前台先退回顯示本機三趟既有行程，不會出現空白
      return includeDrafts ? [] : LOCAL_JOURNEYS;
    } catch (err) {
      console.error("[journeys] Supabase fetch failed:", err);
      return LOCAL_JOURNEYS;
    }
  }

  return LOCAL_JOURNEYS;
}

export async function getJourneyBySlug(
  slug: string,
  opts: { includeDrafts?: boolean } = {}
): Promise<Journey | undefined> {
  const includeDrafts = Boolean(opts.includeDrafts);

  if (isSupabaseConfigured()) {
    try {
      const supabase = getSupabaseAdmin();
      let query = supabase
        .from("tb_journeys")
        .select("*")
        .eq("slug", slug)
        .is("deleted_at", null);
      if (!includeDrafts) {
        query = query.eq("draft", false);
      }
      const { data, error } = await query.maybeSingle();
      if (error) {
        console.error("[journeys] getJourneyBySlug error:", error.message);
      } else if (data) {
        return rowToJourney(data as DbJourneyRow);
      }
    } catch (err) {
      console.error("[journeys] getJourneyBySlug failed:", err);
    }
  }

  return LOCAL_JOURNEYS.find((j) => j.slug === slug);
}

// ── 後台管理 CRUD ─────────────────────────────────────────

export async function listAdminJourneys(): Promise<AdminJourneyRecord[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("tb_journeys")
    .select("*")
    .is("deleted_at", null)
    .order("start_date", { ascending: false });

  if (error) throw new Error(error.message);
  return ((data ?? []) as DbJourneyRow[]).map((row) => ({
    journey: rowToJourney(row),
    draft: Boolean(row.draft),
    updatedAt: row.updated_at,
  }));
}

export async function getAdminJourney(
  slug: string
): Promise<AdminJourneyRecord | null> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("tb_journeys")
    .select("*")
    .eq("slug", slug)
    .is("deleted_at", null)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;
  const row = data as DbJourneyRow;
  return {
    journey: rowToJourney(row),
    draft: Boolean(row.draft),
    updatedAt: row.updated_at,
  };
}

export async function upsertJourney(
  journey: Journey,
  draft: boolean
): Promise<AdminJourneyRecord> {
  const supabase = getSupabaseAdmin();
  const row = journeyToRow(journey, draft);
  if (!row.slug) throw new Error("行程網址代稱（slug）不可為空");

  const { data, error } = await supabase
    .from("tb_journeys")
    .upsert(row, { onConflict: "slug" })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  const saved = data as DbJourneyRow;
  return {
    journey: rowToJourney(saved),
    draft: Boolean(saved.draft),
    updatedAt: saved.updated_at,
  };
}

export async function deleteJourney(slug: string): Promise<void> {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase
    .from("tb_journeys")
    .update({ deleted_at: new Date().toISOString() })
    .eq("slug", slug);
  if (error) throw new Error(error.message);
}

/** 一鍵將專案裡既有的 3 趟日本行程匯入 Supabase */
export async function seedLocalJourneysToSupabase(): Promise<number> {
  const supabase = getSupabaseAdmin();
  const rows = LOCAL_JOURNEYS.map((j) => journeyToRow(j, false));
  const { error } = await supabase
    .from("tb_journeys")
    .upsert(rows, { onConflict: "slug" });
  if (error) throw new Error(error.message);
  return rows.length;
}
