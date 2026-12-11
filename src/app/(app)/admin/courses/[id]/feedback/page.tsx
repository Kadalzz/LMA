import type { Metadata } from "next";
import { CourseTabs } from "@/components/admin/AdminTabs";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmSubmit } from "@/components/ui/Form";
import { PageHeader } from "@/components/ui/PageHeader";
import { Table, Td, Th } from "@/components/ui/Table";
import { requireRole } from "@/lib/auth";
import { getAdminCourse } from "@/lib/data/admin";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import { deleteReview } from "../../actions";

export const metadata: Metadata = { title: "Ulasan & Feedback" };

const average = (values: number[]) => (values.length ? (values.reduce((s, v) => s + v, 0) / values.length).toFixed(1) : "-");

export default async function CourseFeedback({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireRole(["admin", "instructor"]);
  const course = await getAdminCourse(id);
  const supabase = await createClient();
  const [{ data: feedbackData }, { data: reviewData }] = await Promise.all([
    supabase.from("course_feedback").select("id, material_score, instructor_score, suggestion, created_at, user:profiles(full_name)").eq("course_id", id).order("created_at", { ascending: false }),
    supabase.from("course_reviews").select("id, rating, comment, created_at, user:profiles(full_name)").eq("course_id", id).order("created_at", { ascending: false }),
  ]);
  const feedback = (feedbackData ?? []) as unknown as { id: string; material_score: number; instructor_score: number; suggestion: string | null; created_at: string; user: { full_name: string } | null }[];
  const reviews = (reviewData ?? []) as unknown as { id: string; rating: number; comment: string | null; created_at: string; user: { full_name: string } | null }[];

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <PageHeader title={course.title} crumbs={[{ label: "Course Management", href: "/admin/courses" }, { label: course.title, href: `/admin/courses/${id}` }, { label: "Ulasan & Feedback" }]} banner={false} />
      <CourseTabs id={id} active="feedback" />
      <div className="grid gap-3 sm:grid-cols-3">
        <Summary label="Rating Ulasan" value={average(reviews.map((r) => r.rating))} caption={`${reviews.length} ulasan`} />
        <Summary label="Nilai Materi" value={average(feedback.map((f) => f.material_score))} caption={`${feedback.length} feedback`} />
        <Summary label="Nilai Instruktur" value={average(feedback.map((f) => f.instructor_score))} caption={`${feedback.length} feedback`} />
      </div>
      <Card className="flex flex-col gap-3">
        <CardHeader title="Feedback Peserta" />
        {feedback.length === 0 ? (
          <EmptyState title="Belum ada feedback" />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Peserta</Th>
                <Th>Materi</Th>
                <Th>Instruktur</Th>
                <Th>Saran</Th>
                <Th>Tanggal</Th>
              </tr>
            </thead>
            <tbody>
              {feedback.map((f) => (
                <tr key={f.id}>
                  <Td>{f.user?.full_name}</Td>
                  <Td>{f.material_score} / 5</Td>
                  <Td>{f.instructor_score} / 5</Td>
                  <Td>{f.suggestion ?? "-"}</Td>
                  <Td>{formatDate(f.created_at)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
      <Card className="flex flex-col gap-3">
        <CardHeader title="Ulasan Publik" />
        {reviews.length === 0 ? (
          <EmptyState title="Belum ada ulasan" />
        ) : (
          reviews.map((r) => (
            <div key={r.id} className="flex items-start justify-between gap-3 rounded-lg border border-line p-3">
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-ink">
                  {r.user?.full_name} · {r.rating} / 5
                </p>
                {r.comment && <p className="text-[13px] text-ink">{r.comment}</p>}
                <p className="text-xs text-muted">{formatDate(r.created_at)}</p>
              </div>
              <form action={deleteReview}>
                <input type="hidden" name="id" value={r.id} />
                <input type="hidden" name="course_id" value={id} />
                <ConfirmSubmit variant="link" title="Hapus ulasan ini?" message="Ulasan akan dihapus permanen dari halaman course." confirmLabel="Ya, Hapus Ulasan">
                  Hapus
                </ConfirmSubmit>
              </form>
            </div>
          ))
        )}
      </Card>
    </div>
  );
}

function Summary({ label, value, caption }: { label: string; value: string; caption: string }) {
  return (
    <div className="rounded-xl border border-line bg-white p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="text-2xl font-bold text-ink">{value}</p>
      <p className="text-xs text-muted">{caption}</p>
    </div>
  );
}
