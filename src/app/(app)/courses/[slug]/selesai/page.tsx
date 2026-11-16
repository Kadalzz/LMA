import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { LinkButton } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { CourseThumbnail, sceneForCategory } from "@/components/ui/CourseThumbnail";
import { LibIcon } from "@/components/ui/Icon";
import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { requireUser } from "@/lib/auth";
import { getCatalog, getCourseBySlug } from "@/lib/data/courses";
import { createClient } from "@/lib/supabase/server";
import { LEVEL_LABEL } from "@/lib/types";
import { formatDate, formatDuration } from "@/lib/utils";

export const metadata: Metadata = { title: "Course Selesai" };

export default async function CourseCompletedPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { user } = await requireUser();
  const course = await getCourseBySlug(slug);
  if (!course) notFound();
  const supabase = await createClient();
  const [{ data: enrollment }, { data: certificate }, { data: enrolled }, { count: quizzes }, { count: assignments }, catalog] = await Promise.all([
    supabase.from("enrollments").select("status, completed_at").eq("user_id", user.id).eq("course_id", course.id).maybeSingle(),
    supabase.from("certificates").select("id, final_score").eq("user_id", user.id).eq("course_id", course.id).maybeSingle(),
    supabase.from("enrollments").select("course_id").eq("user_id", user.id),
    supabase.from("quizzes").select("id", { count: "exact", head: true }).eq("course_id", course.id),
    supabase.from("assignments").select("id", { count: "exact", head: true }).eq("course_id", course.id),
    getCatalog(),
  ]);
  if (enrollment?.status !== "completed") redirect(`/courses/${slug}`);

  const taken = new Set((enrolled ?? []).map((e) => e.course_id));
  const next = catalog.filter((c) => !taken.has(c.id)).slice(0, 3);
  const modules = course.modules_full.length;
  const parts = [`semua ${modules} modul`, quizzes ? `${quizzes} quiz` : null, assignments ? `${assignments} tugas` : null].filter(Boolean).join(", ");

  return (
    <PageLayout
      header={
        <PageHeader
          title="Selamat!"
          description="Kamu telah menyelesaikan course ini."
          crumbs={[{ label: "My Learning", href: "/my-learning" }, { label: course.title }]}
        />
      }
      aside={
        <Card className="flex flex-col gap-3">
          <CardHeader title="Rekomendasi Berikutnya" size="md" />
          {next.length === 0 && <p className="text-[13px] text-muted">Kamu sudah menjelajahi semua course.</p>}
          {next.map((c) => (
            <a key={c.id} href={`/courses/${c.slug}`} className="flex items-center gap-3 rounded-lg p-1 hover:bg-canvas">
              <CourseThumbnail src={c.thumbnail_url} alt={c.title} scene={sceneForCategory(c.category?.slug)} className="h-10 w-14 shrink-0 rounded-md" />
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold text-navy-dark">{c.title}</p>
                <p className="text-xs text-muted">
                  {c.modules[0]?.count ?? 0} Modules · {LEVEL_LABEL[c.level]}
                </p>
              </div>
            </a>
          ))}
        </Card>
      }
    >
      <Card className="flex flex-col items-center gap-4 py-8 text-center">
        <span className="grid size-[72px] place-items-center rounded-full bg-accent-light text-accent">
          <LibIcon name="award" size={36} />
        </span>
        <h2 className="text-[28px] font-bold text-navy-dark">Course selesai! 🎉</h2>
        <p className="max-w-[640px] text-[13px] text-muted">
          Kamu menyelesaikan {parts} di &ldquo;{course.title}&rdquo;.
          {certificate ? " Sertifikatmu sudah diterbitkan otomatis." : ""}
        </p>
        <div className="grid w-full gap-3 sm:grid-cols-4">
          <Tile value={certificate?.final_score != null ? `${Math.round(Number(certificate.final_score))} / 100` : "-"} label="Nilai Akhir" />
          <Tile value={formatDuration(course.duration_minutes)} label="Durasi Belajar" />
          <Tile value={`${modules} / ${modules}`} label="Modul" />
          <Tile value={enrollment.completed_at ? formatDate(enrollment.completed_at) : "-"} label="Selesai" />
        </div>
        <div className="flex gap-2.5">
          {certificate && (
            <LinkButton href={`/certificates/${certificate.id}`} className="h-10">
              Lihat Sertifikat
            </LinkButton>
          )}
          <LinkButton href="/courses" variant="outline" className="h-10">
            Jelajahi Course Lain
          </LinkButton>
        </div>
      </Card>
    </PageLayout>
  );
}

function Tile({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-lg bg-canvas py-4">
      <span className="text-xl font-bold text-navy-dark">{value}</span>
      <span className="text-xs text-muted">{label}</span>
    </div>
  );
}
