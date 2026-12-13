import { notFound, redirect } from "next/navigation";
import JourneyEditor from "@/components/admin/JourneyEditor";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { getAdminJourney } from "@/lib/journeys-db";

export const dynamic = "force-dynamic";

export default async function AdminEditJourneyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  if (!(await isAdminAuthenticated())) redirect("/admin");
  const { slug } = await params;
  const record = await getAdminJourney(slug);
  if (!record) notFound();

  return (
    <JourneyEditor
      initialJourney={record.journey}
      initialDraft={record.draft}
    />
  );
}
