import type { Metadata, Viewport } from "next";
import { Noto_Sans_TC, JetBrains_Mono, Caveat } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Dock from "@/components/Dock";
import Footer from "@/components/Footer";
import { getSiteUrl } from "@/lib/site";

const themeScript = `(function(){try{var d=document.documentElement;var t=localStorage.getItem('theme');if(t==='dark'){d.classList.add('dark')}else{d.classList.add('light')}}catch(e){document.documentElement.classList.add('light')}})();`;

const notoTC = Noto_Sans_TC({
  variable: "--font-noto-tc",
  weight: ["300", "400", "500", "700"],
  preload: false,
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

const caveat = Caveat({
  variable: "--font-caveat",
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: "ROYO.LOG — 程式、日常與日本行程",
    template: "%s — ROYO.LOG",
  },
  description:
    "系統工程師的個人筆記：開發踩雷、AI 實驗、開箱紀錄，還有排到轉車時間都算好的日本自由行攻略。",
  openGraph: {
    type: "website",
    locale: "zh_TW",
    siteName: "ROYO.LOG",
    title: "ROYO.LOG — 程式、日常與日本行程",
    description:
      "系統工程師的個人筆記：開發踩雷、AI 實驗、開箱紀錄，還有排到轉車時間都算好的日本自由行攻略。",
    images: [{ url: "/journey-okayama-kobe-osaka.png", alt: "ROYO.LOG" }],
  },
  twitter: {
    card: "summary_large_image",
  },
};

// viewportFit: cover 讓 env(safe-area-inset-*) 在 iPhone 等有瀏海/手勢條的裝置生效
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="zh-Hant"
      suppressHydrationWarning
      className={`${notoTC.variable} ${jetbrains.variable} ${caveat.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full flex flex-col bg-cream text-ink font-sans">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
        <Dock />
      </body>
    </html>
  );
}
