"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import PhotoUploader from "@/components/admin/PhotoUploader";
import type { Journey, JourneyDay, JourneyScope } from "@/lib/journeys";

function todayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(now.getDate()).padStart(2, "0")}`;
}

function emptyJourney(): Journey {
  const today = todayIso();
  return {
    slug: "",
    name: "",
    place: "日本 · 東京",
    scope: "overseas",
    startDate: today,
    endDate: today,
    tone: "forest",
    excerpt: "",
    tags: [],
    days: [
      {
        day: 1,
        title: "抵達與市區散步",
        summary: "",
        lodging: "",
        points: [],
        blocks: [
          {
            period: "afternoon",
            label: "下午",
            items: [],
          },
        ],
      },
    ],
  };
}

export default function JourneyEditor({
  initialJourney,
  initialDraft = false,
}: {
  initialJourney?: Journey | null;
  initialDraft?: boolean;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"form" | "json">("form");
  const [journey, setJourney] = useState<Journey>(
    initialJourney ?? emptyJourney()
  );
  const [tagsText, setTagsText] = useState(
    (initialJourney?.tags ?? []).join(", ")
  );
  const [jsonText, setJsonText] = useState(
    JSON.stringify(initialJourney ?? emptyJourney(), null, 2)
  );
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  function switchMode(next: "form" | "json") {
    setError("");
    if (next === "json") {
      const merged: Journey = {
        ...journey,
        tags: tagsText
          .split(/[,，]/)
          .map((t) => t.trim())
          .filter(Boolean),
      };
      setJsonText(JSON.stringify(merged, null, 2));
      setMode("json");
    } else {
      try {
        const parsed = JSON.parse(jsonText) as Journey;
        setJourney(parsed);
        setTagsText((parsed.tags ?? []).join(", "));
        setMode("form");
      } catch {
        setError("JSON 格式有誤，請檢查括號或逗號後再切回表單模式");
      }
    }
  }

  function updateDay(index: number, patch: Partial<JourneyDay>) {
    setJourney((prev) => {
      const days = [...(prev.days ?? [])];
      days[index] = { ...days[index], ...patch };
      return { ...prev, days };
    });
  }

  function addDay() {
    setJourney((prev) => {
      const days = [...(prev.days ?? [])];
      const nextNum = days.length + 1;
      days.push({
        day: nextNum,
        title: `第 ${nextNum} 天行程`,
        summary: "",
        lodging: "",
        points: [],
        blocks: [],
      });
      return { ...prev, days };
    });
  }

  function addSpotToDay(dayIndex: number) {
    setJourney((prev) => {
      const days = [...(prev.days ?? [])];
      const d = { ...days[dayIndex] };
      const blocks = d.blocks ? [...d.blocks] : [];
      if (blocks.length === 0) {
        blocks.push({ period: "morning", label: "行程", items: [] });
      }
      const lastBlock = { ...blocks[blocks.length - 1] };
      const items = [...lastBlock.items];
      const no = String(
        items.filter((it) => it.type === "spot").length + 1
      ).padStart(2, "0");
      items.push({
        type: "spot",
        spot: { no, name: "", time: "", desc: "", mapUrl: "" },
      });
      lastBlock.items = items;
      blocks[blocks.length - 1] = lastBlock;
      d.blocks = blocks;
      days[dayIndex] = d;
      return { ...prev, days };
    });
  }

  function updateSpot(
    dayIndex: number,
    blockIndex: number,
    itemIndex: number,
    field: "name" | "time" | "desc" | "mapUrl",
    value: string
  ) {
    setJourney((prev) => {
      const days = [...(prev.days ?? [])];
      const d = { ...days[dayIndex] };
      const blocks = [...(d.blocks ?? [])];
      const b = { ...blocks[blockIndex] };
      const items = [...b.items];
      const item = items[itemIndex];
      if (item && item.type === "spot") {
        items[itemIndex] = {
          type: "spot",
          spot: { ...item.spot, [field]: value },
        };
      }
      b.items = items;
      blocks[blockIndex] = b;
      d.blocks = blocks;
      days[dayIndex] = d;
      return { ...prev, days };
    });
  }

  async function save(draft: boolean) {
    setError("");
    setStatus("");

    let payload: Journey;
    if (mode === "json") {
      try {
        payload = JSON.parse(jsonText) as Journey;
      } catch {
        setError("JSON 格式有誤，請先修正再儲存");
        return;
      }
    } else {
      payload = {
        ...journey,
        tags: tagsText
          .split(/[,，]/)
          .map((t) => t.trim())
          .filter(Boolean),
      };
    }

    if (!payload.name?.trim() || !payload.slug?.trim()) {
      setError("請填寫行程名稱與網址代稱（slug，例：tokyo-2027）");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/journeys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ journey: payload, draft }),
      });
      const data = (await res.json()) as {
        record?: { journey: Journey };
        error?: string;
      };
      if (!res.ok || !data.record) {
        setError(data.error || "儲存失敗");
        return;
      }

      const saved = data.record.journey;
      setJourney(saved);
      setJsonText(JSON.stringify(saved, null, 2));
      setStatus(
        draft
          ? `已存成草稿（/journey/${saved.slug}）`
          : `行程已發佈上線！/journey/${saved.slug}`
      );
      if (!initialJourney) {
        router.replace(`/admin/journey/${saved.slug}`);
      }
    } catch {
      setError("網路錯誤，請再試一次");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-[860px] px-5 pb-32 pt-24 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin"
          className="text-sm text-ink-soft transition-colors hover:text-forest"
        >
          ← 回到後台
        </Link>
        {journey.slug && !initialDraft && (
          <Link
            href={`/journey/${journey.slug}`}
            target="_blank"
            className="font-mono text-xs text-forest underline underline-offset-4"
          >
            /journey/{journey.slug} ↗
          </Link>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-medium tracking-tight">
          {initialJourney ? "編輯旅遊行程" : "新增旅遊行程"}
        </h1>
        <div className="flex gap-1 rounded-[var(--radius-pill)] bg-cream-2 p-1 text-xs">
          <button
            type="button"
            onClick={() => switchMode("form")}
            className={`rounded-[var(--radius-pill)] px-3.5 py-1.5 font-medium ${
              mode === "form" ? "bg-paper text-forest" : "text-ink-soft"
            }`}
          >
            表單編輯
          </button>
          <button
            type="button"
            onClick={() => switchMode("json")}
            className={`rounded-[var(--radius-pill)] px-3.5 py-1.5 font-medium ${
              mode === "json" ? "bg-paper text-forest" : "text-ink-soft"
            }`}
          >
            JSON 貼上模式
          </button>
        </div>
      </div>

      {mode === "json" ? (
        <div className="mt-6 space-y-3">
          <p className="text-xs leading-6 text-ink-soft">
            如果行程是請 AI 排好的，直接貼上完整的 Journey JSON 就能一鍵發佈（保留完整地圖座標、餐廳與預算表）。
          </p>
          <textarea
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            rows={22}
            spellCheck={false}
            className="w-full rounded-[var(--radius-md)] border border-[color:var(--sc-line)] bg-paper p-4 font-mono text-xs leading-6 text-ink outline-none focus:border-forest"
          />
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {/* 基本資訊 */}
          <div className="nordic-card grid gap-4 p-5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-ink-mute">行程名稱</label>
              <input
                type="text"
                value={journey.name}
                onChange={(e) =>
                  setJourney((p) => ({ ...p, name: e.target.value }))
                }
                placeholder="例：東京 5天4夜"
                className="w-full rounded-[var(--radius-sm)] border border-[color:var(--sc-line)] bg-cream px-3 py-2 text-sm text-ink outline-none focus:border-forest"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-ink-mute">
                網址代稱（slug，英文與數字）
              </label>
              <input
                type="text"
                value={journey.slug}
                onChange={(e) =>
                  setJourney((p) => ({ ...p, slug: e.target.value }))
                }
                placeholder="例：tokyo-2027"
                disabled={Boolean(initialJourney)}
                className="w-full rounded-[var(--radius-sm)] border border-[color:var(--sc-line)] bg-cream px-3 py-2 font-mono text-sm text-ink outline-none focus:border-forest disabled:opacity-60"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-ink-mute">地點</label>
              <input
                type="text"
                value={journey.place}
                onChange={(e) =>
                  setJourney((p) => ({ ...p, place: e.target.value }))
                }
                placeholder="例：日本 · 東京"
                className="w-full rounded-[var(--radius-sm)] border border-[color:var(--sc-line)] bg-cream px-3 py-2 text-sm text-ink outline-none focus:border-forest"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-ink-mute">範圍</label>
                <select
                  value={journey.scope}
                  onChange={(e) =>
                    setJourney((p) => ({
                      ...p,
                      scope: e.target.value as JourneyScope,
                    }))
                  }
                  className="w-full rounded-[var(--radius-sm)] border border-[color:var(--sc-line)] bg-cream px-2.5 py-2 text-sm text-ink"
                >
                  <option value="overseas">海外</option>
                  <option value="domestic">國內</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-ink-mute">色調</label>
                <select
                  value={journey.tone}
                  onChange={(e) =>
                    setJourney((p) => ({
                      ...p,
                      tone: e.target.value as Journey["tone"],
                    }))
                  }
                  className="w-full rounded-[var(--radius-sm)] border border-[color:var(--sc-line)] bg-cream px-2.5 py-2 text-sm text-ink"
                >
                  <option value="forest">森林綠</option>
                  <option value="deep">深海藍</option>
                  <option value="wood">暖木色</option>
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs text-ink-mute">出發日期</label>
              <input
                type="date"
                value={journey.startDate}
                onChange={(e) =>
                  setJourney((p) => ({ ...p, startDate: e.target.value }))
                }
                className="w-full rounded-[var(--radius-sm)] border border-[color:var(--sc-line)] bg-cream px-3 py-2 font-mono text-sm text-ink"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-ink-mute">回程日期</label>
              <input
                type="date"
                value={journey.endDate}
                onChange={(e) =>
                  setJourney((p) => ({ ...p, endDate: e.target.value }))
                }
                className="w-full rounded-[var(--radius-sm)] border border-[color:var(--sc-line)] bg-cream px-3 py-2 font-mono text-sm text-ink"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-ink-mute">一句話簡介</label>
              <input
                type="text"
                value={journey.excerpt}
                onChange={(e) =>
                  setJourney((p) => ({ ...p, excerpt: e.target.value }))
                }
                placeholder="簡短介紹這趟行程的重點"
                className="w-full rounded-[var(--radius-sm)] border border-[color:var(--sc-line)] bg-cream px-3 py-2 text-sm text-ink outline-none focus:border-forest"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-ink-mute">
                標籤（用逗號分隔）
              </label>
              <input
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="例：東京, 美食, 散步"
                className="w-full rounded-[var(--radius-sm)] border border-[color:var(--sc-line)] bg-cream px-3 py-2 text-sm text-ink outline-none focus:border-forest"
              />
            </div>
          </div>

          {/* 封面圖 */}
          <div className="nordic-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-medium text-ink-soft">
                行程封面圖（選填）
              </span>
              <div className="flex items-center gap-2">
                <PhotoUploader
                  folder="journey"
                  label={journey.cover ? "更換封面" : "上傳封面圖"}
                  onUploaded={(imgs) => {
                    if (imgs[0]) {
                      setJourney((p) => ({ ...p, cover: imgs[0].publicUrl }));
                    }
                  }}
                />
                {journey.cover && (
                  <button
                    type="button"
                    onClick={() =>
                      setJourney((p) => ({ ...p, cover: undefined }))
                    }
                    className="text-xs text-ink-mute hover:text-brick"
                  >
                    移除
                  </button>
                )}
              </div>
            </div>
            {journey.cover && (
              <div className="mt-3 overflow-hidden rounded-[var(--radius-sm)] bg-cream-2">
                <img
                  src={journey.cover}
                  alt={journey.name}
                  className="max-h-56 w-full object-cover"
                />
              </div>
            )}
          </div>

          {/* 每日行程簡易編輯 */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-medium">每日行程</h2>
              <button
                type="button"
                onClick={addDay}
                className="rounded-[var(--radius-pill)] bg-cream-2 px-3.5 py-1.5 text-xs font-medium text-forest hover:bg-forest hover:text-cream"
              >
                + 新增一天
              </button>
            </div>

            {(journey.days ?? []).map((day, dIdx) => (
              <div key={day.day} className="nordic-card space-y-3 p-4 sm:p-5">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs font-semibold text-forest">
                    Day {day.day}
                  </span>
                  <input
                    type="text"
                    value={day.title}
                    onChange={(e) =>
                      updateDay(dIdx, { title: e.target.value })
                    }
                    placeholder="當日標題"
                    className="flex-1 rounded-[var(--radius-sm)] border border-[color:var(--sc-line)] bg-cream px-3 py-1.5 text-sm font-medium text-ink outline-none focus:border-forest"
                  />
                </div>
                <textarea
                  value={day.summary ?? ""}
                  onChange={(e) =>
                    updateDay(dIdx, { summary: e.target.value })
                  }
                  rows={2}
                  placeholder="當日行程摘要（選填）"
                  className="w-full rounded-[var(--radius-sm)] border border-[color:var(--sc-line)] bg-cream px-3 py-2 text-xs leading-6 text-ink outline-none focus:border-forest"
                />
                <input
                  type="text"
                  value={day.lodging ?? ""}
                  onChange={(e) =>
                    updateDay(dIdx, { lodging: e.target.value })
                  }
                  placeholder="當晚住宿（選填）"
                  className="w-full rounded-[var(--radius-sm)] border border-[color:var(--sc-line)] bg-cream px-3 py-1.5 text-xs text-ink outline-none focus:border-forest"
                />

                {/* 當日景點列表 */}
                <div className="space-y-2 border-t border-[color:var(--sc-line)] pt-3">
                  {(day.blocks ?? []).map((blk, bIdx) =>
                    blk.items.map((item, iIdx) =>
                      item.type === "spot" ? (
                        <div
                          key={`${bIdx}-${iIdx}`}
                          className="grid gap-2 rounded-[var(--radius-sm)] bg-cream p-3 sm:grid-cols-[1fr_120px]"
                        >
                          <input
                            type="text"
                            value={item.spot.name}
                            onChange={(e) =>
                              updateSpot(dIdx, bIdx, iIdx, "name", e.target.value)
                            }
                            placeholder="景點／餐廳名稱"
                            className="rounded border border-[color:var(--sc-line)] bg-paper px-2.5 py-1.5 text-xs text-ink outline-none focus:border-forest"
                          />
                          <input
                            type="text"
                            value={item.spot.time ?? ""}
                            onChange={(e) =>
                              updateSpot(dIdx, bIdx, iIdx, "time", e.target.value)
                            }
                            placeholder="時間 例 10:00"
                            className="rounded border border-[color:var(--sc-line)] bg-paper px-2.5 py-1.5 font-mono text-xs text-ink outline-none focus:border-forest"
                          />
                          <input
                            type="text"
                            value={item.spot.desc ?? ""}
                            onChange={(e) =>
                              updateSpot(dIdx, bIdx, iIdx, "desc", e.target.value)
                            }
                            placeholder="備註說明（選填）"
                            className="rounded border border-[color:var(--sc-line)] bg-paper px-2.5 py-1.5 text-xs text-ink outline-none focus:border-forest sm:col-span-2"
                          />
                        </div>
                      ) : null
                    )
                  )}
                  <button
                    type="button"
                    onClick={() => addSpotToDay(dIdx)}
                    className="text-xs font-medium text-forest hover:underline"
                  >
                    + 新增景點
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {error && <p className="mt-5 text-sm text-brick">{error}</p>}
      {status && <p className="mt-5 text-sm font-medium text-forest">{status}</p>}

      <div className="mt-6 flex flex-wrap items-center gap-3">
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
  );
}
