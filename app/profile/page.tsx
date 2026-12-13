import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "關於我",
  description: "Harry 的個人簡介：平日當系統工程師，下班放鬆、拍照、打電動，喜歡去日本走走。",
};

const INTERESTS = ["咖啡", "攝影", "遊戲", "日本旅遊"];

export default function ProfilePage() {
  return (
    <div className="mx-auto max-w-[920px] px-6 pb-24 pt-28 sm:px-10 sm:pt-32">
      <div className="nordic-card overflow-hidden p-7 sm:p-11">
        <div className="grid items-center gap-8 md:grid-cols-[240px_1fr] md:gap-11">
          {/* 拍立得風頭像 */}
          <div className="mx-auto w-[220px] shrink-0 md:mx-0 md:w-full">
            <div className="relative -rotate-2 rounded-[var(--radius-sm)] border border-[color:var(--sc-line)] bg-[color:var(--sc-cream)] p-3 pb-7 shadow-[var(--shadow-soft)] transition-transform duration-300 hover:rotate-0">
              <div className="aspect-square overflow-hidden rounded-[4px] bg-cream-2">
                <img
                  src="/photo_me.png"
                  alt="Harry 的插畫頭像"
                  className="h-full w-full object-cover object-top"
                />
              </div>
              <p
                className="mt-3 text-center text-xl font-semibold leading-none text-ink-soft"
                style={{ fontFamily: "var(--font-hand), cursive" }}
              >
                This is me
              </p>
            </div>
          </div>

          {/* 個人簡介 */}
          <div className="min-w-0">
            <h1 className="text-[clamp(28px,4vw,40px)] font-medium leading-tight tracking-tight text-ink">
              嗨，我是 <span className="text-forest">Harry</span>
            </h1>
            <p className="mt-2 font-mono text-sm text-ink-mute">
              系統工程師 · 桃園
            </p>

            <p className="mt-5 text-[15px] leading-8 text-ink-soft sm:text-base">
              平日當系統工程師，下班就是好好放鬆——喝杯咖啡、隨手拍拍照、打打電動，有空的時候喜歡去日本走走。
            </p>
            <p className="mt-3 text-[15px] leading-8 text-ink-soft sm:text-base">
              這個部落格沒什麼特別的定位，單純用來隨手記點生活，順便放一下排好的旅遊行程跟日常筆記。
            </p>

            {/* 興趣標籤 */}
            <div className="mt-6 flex flex-wrap gap-2">
              {INTERESTS.map((tag) => (
                <span
                  key={tag}
                  className="rounded-[var(--radius-pill)] bg-cream-2 px-3.5 py-1.5 text-xs font-medium text-ink-soft"
                >
                  {tag}
                </span>
              ))}
            </div>

            {/* 聯絡連結 */}
            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[color:var(--sc-line)] pt-5 text-sm">
              <a
                href="https://github.com/harry814104"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-forest underline decoration-[color:var(--sc-wood)] underline-offset-4 transition-colors hover:text-wood-dark"
              >
                GitHub (@egoistroyo) ↗
              </a>
              <a
                href="https://www.instagram.com/egoistroyo/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-ink-soft transition-colors hover:text-forest"
              >
                Instagram ↗
              </a>
              <a
                href="mailto:egoistroyo@gmail.com"
                className="text-ink-soft transition-colors hover:text-forest"
              >
                egoistroyo@gmail.com
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* 快速導覽 */}
      <div className="mt-6 flex flex-wrap gap-3 text-sm">
        <Link
          href="/journey"
          className="rounded-[var(--radius-pill)] bg-forest px-5 py-2.5 font-medium text-cream transition-transform hover:-translate-y-0.5"
        >
          看我的日本行程 →
        </Link>
        <Link
          href="/journal"
          className="rounded-[var(--radius-pill)] border border-[color:var(--sc-line)] bg-paper px-5 py-2.5 font-medium text-ink transition-colors hover:border-forest hover:text-forest"
        >
          逛逛日誌文章
        </Link>
      </div>
    </div>
  );
}
