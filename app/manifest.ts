import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ROYO.LOG",
    short_name: "ROYO.LOG",
    description: "Harry 的隨手紀錄與日本旅遊行程。",
    start_url: "/",
    display: "standalone",
    background_color: "#f5f0e6",
    theme_color: "#3e574b",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
