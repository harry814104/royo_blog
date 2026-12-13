import type { MetadataRoute } from "next";
import { getAllJourneys } from "@/lib/journeys-db";
import { getAllPosts } from "@/lib/posts";
import { getSiteUrl } from "@/lib/site";

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getSiteUrl();
  const [journeys, posts] = await Promise.all([
    getAllJourneys(),
    getAllPosts(),
  ]);

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: base, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/journey`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/journal`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/profile`, changeFrequency: "monthly", priority: 0.6 },
  ];

  const journeyRoutes: MetadataRoute.Sitemap = journeys.map((j) => ({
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
