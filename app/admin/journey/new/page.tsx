import { redirect } from "next/navigation";
import JourneyEditor from "@/components/admin/JourneyEditor";
import { isAdminAuthenticated } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export default async function AdminNewJourneyPage() {
  if (!(await isAdminAuthenticated())) redirect("/admin");
  return <JourneyEditor />;
}
