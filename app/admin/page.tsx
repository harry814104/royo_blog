import AdminDashboard from "@/components/admin/AdminDashboard";
import { isAdminAuthenticated, isAdminConfigured } from "@/lib/admin-auth";
import { isR2Configured } from "@/lib/r2";
import { isSupabaseConfigured } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const authenticated = await isAdminAuthenticated();
  return (
    <AdminDashboard
      initialAuth={authenticated}
      envStatus={{
        admin: isAdminConfigured(),
        supabase: isSupabaseConfigured(),
        r2: isR2Configured(),
      }}
    />
  );
}
