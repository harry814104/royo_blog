import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-[1160px] flex-col items-start justify-center px-6 py-28 sm:px-10">
      <p className="font-mono text-sm font-medium text-forest">404</p>
      <h1 className="mt-2 text-3xl font-medium tracking-tight sm:text-4xl">
        找不到這個頁面
      </h1>
      <p className="mt-3 max-w-md text-base leading-7 text-ink-soft">
        網址可能打錯了，或是這篇文章／行程已經搬家。你可以先回首頁，或直接逛逛行程與日誌。
      </p>
      <div className="mt-7 flex flex-wrap gap-3">
        <Link
          href="/"
          className="rounded-[var(--radius-pill)] bg-forest px-6 py-2.5 text-sm font-medium text-cream"
        >
          回首頁
        </Link>
        <Link
          href="/journey"
          className="rounded-[var(--radius-pill)] border border-[color:var(--sc-line)] bg-paper px-6 py-2.5 text-sm font-medium text-ink transition-colors hover:border-forest hover:text-forest"
        >
          看日本行程
        </Link>
      </div>
    </div>
  );
}
