import Link from "next/link";

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-[color:var(--sc-line)] bg-[color:var(--sc-cream-2)]">
      <div className="mx-auto grid max-w-[1160px] gap-10 px-6 py-14 sm:grid-cols-2 sm:px-10 lg:grid-cols-3">
        <div className="max-w-sm">
          <p className="text-lg font-medium tracking-tight">
            ROYO<span className="font-mono text-forest">.LOG</span>
          </p>
          <p className="mt-3 text-sm leading-7 text-ink-soft">
            寫程式、喝咖啡，偶爾飛去日本看 LIVE。這裡放我的系統開發筆記、開箱紀錄與日本自由行攻略。
          </p>
        </div>

        <div className="text-sm">
          <p className="mb-3 text-xs font-medium tracking-wider text-ink-mute">
            站內導覽
          </p>
          <ul className="space-y-2 text-ink-soft">
            <li>
              <Link href="/" className="transition-colors hover:text-forest">
                首頁
              </Link>
            </li>
            <li>
              <Link href="/journey" className="transition-colors hover:text-forest">
                旅遊行程
              </Link>
            </li>
            <li>
              <Link href="/journal" className="transition-colors hover:text-forest">
                日誌與技術筆記
              </Link>
            </li>
            <li>
              <Link href="/profile" className="transition-colors hover:text-forest">
                關於我
              </Link>
            </li>
          </ul>
        </div>

        <div className="text-sm">
          <p className="mb-3 text-xs font-medium tracking-wider text-ink-mute">
            聯絡與社群
          </p>
          <ul className="space-y-2 text-ink-soft">
            <li>
              <a
                href="https://github.com/harry814104"
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-forest"
              >
                GitHub · @egoistroyo ↗
              </a>
            </li>
            <li>
              <a
                href="https://www.instagram.com/egoistroyo/"
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-forest"
              >
                Instagram · @egoistroyo ↗
              </a>
            </li>
            <li>
              <a
                href="mailto:egoistroyo@gmail.com"
                className="transition-colors hover:text-forest"
              >
                Email · egoistroyo@gmail.com
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[color:var(--sc-line)]">
        <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-2 px-6 pb-28 pt-5 text-xs text-ink-mute sm:px-10 sm:pb-24">
          <p>© {new Date().getFullYear()} Harry · ROYO.LOG</p>
          <p className="font-mono">Taoyuan, Taiwan</p>
        </div>
      </div>
    </footer>
  );
}
