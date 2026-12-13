import type { MetadataRoute } from "next";
import { JOURNEYS } from "@/lib/journeys";
import { getAllPosts } from "@/lib/posts";
import { getSiteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = getSiteUrl();
  const posts = getAllPosts();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: base, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/journey`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/journal`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/profile`, changeFrequency: "monthly", priority: 0.6 },
  ];

  const journeyRoutes: MetadataRoute.Sitemap = JOURNEYS.map((j) => ({
    url: `${base}/journey/${j.slug}`,
    lastModified: new Date(j.startDate),
    changeFrequency: "monthly",
    priority: 0.85,
  }));

  const postRoutes: MetadataRoute.Sitemap = posts.map((p) => ({
    url: `${base}/journal/${p.slug}`,
    lastModified: new Date(p.date),
    changeFrequency: "monthly",
    priority: 0.75,
  }));

  return [...staticRoutes, ...journeyRoutes, ...postRoutes];
}
