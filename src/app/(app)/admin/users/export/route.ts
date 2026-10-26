import { getCurrentUser } from "@/lib/auth";
import { csvResponse } from "@/lib/csv";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const session = await getCurrentUser();
  if (!session || session.profile.role !== "admin") return new Response("Forbidden", { status: 403 });
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("full_name, email, role, department, is_active, created_at").order("full_name");
  return csvResponse(`lma-users-${new Date().toISOString().slice(0, 10)}.csv`, data ?? []);
}
