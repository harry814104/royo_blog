import Link from "next/link";
import { ArrowRight, CategoryIcon } from "@/components/JournalIcons";
import { dayCount, formatRange, type Journey } from "@/lib/journeys";
import { getAllJourneys } from "@/lib/journeys-db";
import { CATEGORIES, formatDate, getAllPosts, readLabel } from "@/lib/posts";

export const revalidate = 60;

function featuredJourneys(journeys: Journey[]): {
  lead?: Journey;
  others: Journey[];
} {
  const detailed = journeys.filter((j) => (j.days?.length ?? 0) > 1);
  const pool = detailed.length > 0 ? detailed : journeys;
  const sorted = [...pool].sort(
    (a, b) => +new Date(b.startDate) - +new Date(a.startDate)
  );
  // 優先把有封面圖的行程放在主卡片位置
  const coverIdx = sorted.findIndex((j) => Boolean(j.cover));
  if (coverIdx > 0) {
    const [withCover] = sorted.splice(coverIdx, 1);
    sorted.unshift(withCover);
  }
  return { lead: sorted[0], others: sorted.slice(1, 3) };
}

export default async function Home() {
  const [journeys, allPosts] = await Promise.all([
    getAllJourneys(),
    getAllPosts(),
  ]);
  const { lead, others } = featuredJourneys(journeys);
  const latestPosts = allPosts.slice(0, 5);

  return (
    <div className="mx-auto max-w-[1160px] px-6 sm:px-10">
      {/* Hero：低調隨性的自我介紹 */}
      <section className="max-w-3xl pb-14 pt-28 sm:pb-16 sm:pt-36">
        <h1 className="text-[clamp(34px,5.4vw,56px)] font-medium leading-[1.16] tracking-tight text-ink">
          平日當工程師，
          <br className="hidden sm:inline" />
          有空去日本走走。
        </h1>
        <p className="mt-6 max-w-[66ch] text-base leading-8 text-ink-soft sm:text-[17px]">
          我是 Harry。這裡沒什麼特別的定位，單純用來隨手記點生活，也放一些排好的日本行程跟日常筆記。
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link
            href="/journey"
            className="inline-flex items-center gap-2 rounded-[var(--radius-pill)] bg-forest px-6 py-3 text-sm font-medium text-cream shadow-[var(--shadow-soft)] transition-transform hover:-translate-y-0.5"
          >
            逛日本行程
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/journal"
            className="inline-flex items-center rounded-[var(--radius-pill)] border border-[color:var(--sc-line)] bg-paper px-6 py-3 text-sm font-medium text-ink transition-colors hover:border-forest hover:text-forest"
          >
            看隨手日誌
          </Link>
          <Link
            href="/profile"
            className="py-2 text-sm text-ink-soft transition-colors hover:text-forest sm:px-2"
          >
            關於我 →
          </Link>
        </div>
      </section>

      {/* 自由行行程 */}
      {lead && (
        <section className="border-t border-[color:var(--sc-line)] py-12 sm:py-14">
          <div className="mb-7 flex items-baseline justify-between gap-4">
            <h2 className="text-2xl font-medium tracking-tight">近期自由行攻略</h2>
            <Link
              href="/journey"
              className="shrink-0 text-sm text-ink-soft transition-colors hover:text-forest"
            >
              全部行程 →
            </Link>
          </div>

          <Link
            href={`/journey/${lead.slug}`}
            className="group nordic-card grid overflow-hidden transition-all hover:-translate-y-0.5 hover:border-forest/40 md:grid-cols-[1.15fr_1fr]"
          >
            <div className="aspect-[16/10] w-full overflow-hidden bg-cream-2 md:aspect-auto md:h-full">
              {lead.cover ? (
                <img
                  src={lead.cover}
                  alt={lead.name}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                />
              ) : (
                <div className="grid h-full min-h-[220px] place-items-center bg-deep/90 text-sm text-cream/80">
                  {lead.place}
                </div>
              )}
            </div>
            <div className="flex flex-col justify-between p-6 sm:p-7">
              <div>
                <p className="font-mono text-xs text-ink-mute">
                  {lead.place} · {dayCount(lead)} 天 · {formatRange(lead)}
                </p>
                <h3 className="mt-2.5 text-2xl font-medium leading-snug tracking-tight transition-colors group-hover:text-forest">
                  {lead.name}
                </h3>
                <p className="mt-3 text-sm leading-7 text-ink-soft">
                  {lead.excerpt}
                </p>
                {lead.tags && lead.tags.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {lead.tags.slice(0, 4).map((t) => (
                      <span
                        key={t}
                        className="rounded-[var(--radius-pill)] bg-cream-2 px-2.5 py-1 text-xs text-ink-soft"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-forest">
                查看每日路線與預算
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </Link>

          {others.length > 0 && (
            <div className="mt-5 grid gap-5 md:grid-cols-2">
              {others.map((j) => (
                <Link
                  key={j.slug}
                  href={`/journey/${j.slug}`}
                  className="group nordic-card flex flex-col justify-between p-5 transition-all hover:-translate-y-0.5 hover:border-forest/40 sm:p-6"
                >
                  <div>
                    <p className="font-mono text-xs text-ink-mute">
                      {j.place} · {dayCount(j)} 天 · {formatRange(j)}
                    </p>
                    <h3 className="mt-2 text-lg font-medium leading-snug tracking-tight transition-colors group-hover:text-forest sm:text-xl">
                      {j.name}
                    </h3>
                    <p className="mt-2 line-clamp-2 text-sm leading-7 text-ink-soft">
                      {j.excerpt}
                    </p>
                  </div>
                  {j.tags && j.tags.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {j.tags.slice(0, 4).map((t) => (
                        <span
                          key={t}
                          className="rounded-[var(--radius-pill)] bg-cream-2 px-2.5 py-1 text-[11px] text-ink-soft"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 最新日誌：乾淨的條列式閱讀清單 */}
      <section className="border-t border-[color:var(--sc-line)] py-12 sm:py-14">
        <div className="mb-6 flex items-baseline justify-between gap-4">
          <h2 className="text-2xl font-medium tracking-tight">最新日誌</h2>
          <Link
            href="/journal"
            className="shrink-0 text-sm text-ink-soft transition-colors hover:text-forest"
          >
            全部文章 →
          </Link>
        </div>

        {latestPosts.length === 0 ? (
          <div className="nordic-card p-6 sm:p-7">
            <p className="text-sm leading-7 text-ink-soft">
              文章還在慢慢整理，之後想到什麼就隨手記在這裡。
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[color:var(--sc-line)] border-y border-[color:var(--sc-line)]">
            {latestPosts.map((post) => {
              const c = CATEGORIES[post.cat];
              return (
                <Link
                  key={post.slug}
                  href={`/journal/${post.slug}`}
                  className="group flex flex-col gap-2 py-5 transition-colors sm:flex-row sm:items-baseline sm:gap-6"
                >
                  <div className="flex shrink-0 items-center gap-3 sm:w-44">
                    <time className="font-mono text-xs text-ink-mute">
                      {formatDate(post.date)}
                    </time>
                    <span
                      className="inline-flex items-center gap-1 rounded-[var(--radius-pill)] px-2.5 py-0.5 text-[11px] font-medium"
                      style={{ background: `${c.color}1c`, color: c.color }}
                    >
                      <CategoryIcon cat={post.cat} className="h-3 w-3" />
                      {c.label}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="text-base font-medium leading-7 tracking-tight transition-colors group-hover:text-forest sm:text-[17px]">
                      {post.title}
                    </h3>
                    {post.excerpt && (
                      <p className="mt-1 line-clamp-1 text-sm leading-6 text-ink-soft">
                        {post.excerpt}
                      </p>
                    )}
                  </div>

                  <span className="hidden shrink-0 font-mono text-xs text-ink-mute sm:inline">
                    {readLabel(post)}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
