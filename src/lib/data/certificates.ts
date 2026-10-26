import { createClient } from "@/lib/supabase/server";

export interface MyCertificate {
  id: string;
  certificate_no: string;
  final_score: number | null;
  issued_at: string;
  user: { full_name: string } | null;
  course: { id: string; title: string; slug: string; duration_minutes: number; category: { name: string; slug: string } | null } | null;
}

const SELECT =
  "id, certificate_no, final_score, issued_at, user:profiles!certificates_user_id_fkey(full_name), course:courses(id, title, slug, duration_minutes, category:categories(name, slug))";

export async function getMyCertificates(userId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("certificates").select(SELECT).eq("user_id", userId).order("issued_at", { ascending: false });
  return (data ?? []) as unknown as MyCertificate[];
}

export async function getCertificate(id: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("certificates").select(SELECT).eq("id", id).maybeSingle();
  return data as unknown as MyCertificate | null;
}

export function toPreview(c: MyCertificate) {
  return {
    certificate_no: c.certificate_no,
    full_name: c.user?.full_name ?? "",
    course_title: c.course?.title ?? "",
    issued_at: c.issued_at,
    final_score: c.final_score,
  };
}
