import { cache } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const getStaff = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("id, full_name, role").in("role", ["admin", "instructor"]).order("full_name");
  return data ?? [];
});

export const getAdminCourse = cache(async (id: string) => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("courses")
    .select("id, title, slug, description, thumbnail_url, category_id, instructor_id, level, type, status, language, is_featured, duration_minutes, start_date, end_date, requires_approval")
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  return data;
});
