import type { Metadata } from "next";
import { notFound } from "next/navigation";
import JourneyDetail from "@/components/JourneyDetail";
import { JOURNEYS, getJourney } from "@/lib/journeys";

export function generateStaticParams() {
  return JOURNEYS.map((j) => ({ slug: j.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const j = getJourney(slug);
  if (!j) return { title: "找不到行程" };
  return {
    title: j.name,
    description: j.excerpt,
    openGraph: {
      type: "article",
      title: `${j.name} — ROYO.LOG`,
      description: j.excerpt,
      ...(j.cover ? { images: [{ url: j.cover, alt: j.name }] } : {}),
    },
  };
}

export default async function JourneyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const journey = getJourney(slug);
  if (!journey) notFound();

  return <JourneyDetail journey={journey} />;
}
