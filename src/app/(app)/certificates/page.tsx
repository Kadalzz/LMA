import type { Metadata } from "next";
import Link from "next/link";
import { Award, CalendarDays, Clock, Download, Lock, Star } from "lucide-react";
import { CertificatePreview } from "@/components/course/CertificatePreview";
import { Badge, categoryVariant } from "@/components/ui/Badge";
import { LinkButton, buttonClass } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyPanel, EmptyState, Highlight, NoResults, SearchSummary, clearParam } from "@/components/ui/EmptyState";
import { FilterBar } from "@/components/ui/FilterBar";
import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { Donut } from "@/components/ui/ProgressBar";
import { Tabs } from "@/components/ui/Tabs";
import { requireUser } from "@/lib/auth";
import { getMyCertificates, toPreview } from "@/lib/data/certificates";
import { getEnrollments } from "@/lib/data/learner";
import { formatDate, formatDuration } from "@/lib/utils";

export const metadata: Metadata = { title: "Certificates" };

type Tab = "all" | "in_progress" | "not_earned";

export default async function CertificatesPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: Tab; q?: string; category?: string; sort?: string }>;
}) {
  const sp = await searchParams;
  const tab: Tab = sp.tab ?? "all";
  const { user } = await requireUser();
  const [certs, enrollments] = await Promise.all([getMyCertificates(user.id), getEnrollments(user.id)]);

  const earnedCourses = new Set(certs.map((c) => c.course?.id));
  const inProgress = enrollments.filter((e) => !earnedCourses.has(e.course!.id) && e.status === "in_progress");
  const notEarned = enrollments.filter((e) => !earnedCourses.has(e.course!.id) && e.status !== "in_progress");
  const total = enrollments.length || certs.length;

  const q = sp.q?.toLowerCase();
  let list = certs.filter(
    (c) => (!q || c.course?.title.toLowerCase().includes(q)) && (!sp.category || c.course?.category?.slug === sp.category),
  );
  if (sp.sort === "oldest") list = [...list].reverse();
  const latest = certs[0];
  const categories = [...new Map(certs.filter((c) => c.course?.category).map((c) => [c.course!.category!.slug, c.course!.category!.name])).entries()];
  const tabHref = (t: Tab) => (t === "all" ? "/certificates" : `/certificates?tab=${t}`);

  const header = <PageHeader title="Certificates" description="Showcase your achievements and keep track of your learning journey." />;

  if (certs.length === 0 && enrollments.length === 0) {
    return (
      <div className="flex min-h-[calc(100vh-112px)] flex-col gap-4">
        {header}
        <EmptyPanel
          icon="award"
          title="Belum ada sertifikat"
          description="Selesaikan semua modul, quiz, dan tugas dalam sebuah course untuk mendapatkan sertifikat."
          action={
            <LinkButton href="/my-learning" variant="outline">
              Lanjutkan Belajar
            </LinkButton>
          }
        />
      </div>
    );
  }

  const clearHref = clearParam("/certificates", sp);

  return (
    <PageLayout
      header={header}
      aside={
        <>
          <Card className="flex flex-col gap-4">
            <CardHeader title="Certificate Overview" size="md" />
            <div className="flex items-center gap-4">
              <Donut value={total ? (certs.length / total) * 100 : 0} size={96} />
              <div>
                <p className="text-2xl font-bold text-ink">
                  {certs.length} of {total}
                </p>
                <p className="text-sm text-muted">Certificates Earned</p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <Mini icon={<Award className="size-5 text-success" />} value={certs.length} label="Completed" />
              <Mini icon={<Clock className="size-5 text-primary" />} value={inProgress.length} label="In Progress" />
              <Mini icon={<Lock className="size-5 text-muted" />} value={notEarned.length} label="Not Earned" />
            </div>
          </Card>
          <Card className="flex flex-col gap-3">
            <CardHeader title="Certificate Categories" size="md" />
            {categories.length === 0 && <p className="text-[13px] text-muted">No certificates yet.</p>}
            {categories.map(([slug, name]) => (
              <Link key={slug} href={`/certificates?category=${slug}`} className="flex items-center justify-between text-[13px]">
                <Badge variant={categoryVariant(name)}>{name}</Badge>
                <span className="text-muted">{certs.filter((c) => c.course?.category?.slug === slug).length}</span>
              </Link>
            ))}
          </Card>
          <Card className="flex flex-col gap-3">
            <CardHeader title="Recent Certificates" size="md" />
            {certs.slice(0, 4).map((c) => (
              <Link key={c.id} href={`/certificates/${c.id}`} className="flex items-center gap-3">
                <div className="w-16 shrink-0">
                  <CertificatePreview data={toPreview(c)} compact className="border-2" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-ink">{c.course?.title}</p>
                  <p className="text-xs text-muted">{formatDate(c.issued_at)}</p>
                </div>
                <Badge variant="green">{c.final_score !== null ? Math.round(Number(c.final_score)) : "-"}</Badge>
              </Link>
            ))}
          </Card>
        </>
      }
    >
      <Card className="flex flex-col gap-4">
        <Tabs
          items={[
            { label: "All Certificates", href: tabHref("all"), active: tab === "all", count: certs.length },
            { label: "In Progress", href: tabHref("in_progress"), active: tab === "in_progress", count: inProgress.length },
            { label: "Not Earned", href: tabHref("not_earned"), active: tab === "not_earned", count: notEarned.length },
          ]}
        />
        {tab === "all" ? (
          <>
            <FilterBar
              placeholder="Search certificates..."
              selects={[
                { name: "category", label: "All Categories", options: categories.map(([value, label]) => ({ value, label })) },
                { name: "sort", label: "Newest First", options: [{ value: "oldest", label: "Oldest First" }] },
              ]}
            />
            {latest && !sp.q && !sp.category && (
              <div className="flex flex-col gap-5 rounded-xl border border-line bg-canvas p-4 md:flex-row md:items-center">
                <div className="w-full md:w-60">
                  <CertificatePreview data={toPreview(latest)} compact />
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <Badge variant="green" className="self-start">Latest Certificate</Badge>
                  <p className="text-xl font-bold text-ink">{latest.course?.title}</p>
                  <p className="text-[13px] text-muted">
                    This certificate is awarded for successfully completing all modules, quizzes, and final assignment in the course.
                  </p>
                  <div className="flex flex-wrap gap-5 text-[13px]">
                    <span className="flex items-center gap-1.5">
                      <CalendarDays className="size-4 text-muted" /> Completed {formatDate(latest.issued_at)}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Clock className="size-4 text-muted" /> {formatDuration(latest.course?.duration_minutes ?? 0)}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Star className="size-4 text-accent" /> Final Score {latest.final_score !== null ? Math.round(Number(latest.final_score)) : "-"} / 100
                    </span>
                  </div>
                </div>
                <div className="flex shrink-0 flex-col gap-2">
                  <a href={`/certificates/${latest.id}/download`} className={buttonClass({})}>
                    <Download className="size-4" /> Download Certificate
                  </a>
                  <LinkButton href={`/certificates/${latest.id}`} variant="outline">
                    View Certificate
                  </LinkButton>
                </div>
              </div>
            )}
            {sp.q && list.length > 0 && <SearchSummary count={list.length} query={sp.q} clearHref={clearHref} />}
            <h2 className="text-[17px] font-bold text-ink">My Certificates</h2>
            {list.length === 0 ? (
              sp.q ? (
                <NoResults query={sp.q} clearHref={clearHref} />
              ) : (
                <EmptyState
                  icon="award"
                  title="Belum ada sertifikat"
                  description="Selesaikan semua modul, quiz, dan tugas dalam sebuah course untuk mendapatkan sertifikat."
                  className="py-12"
                  action={
                    <LinkButton href="/my-learning" variant="outline">
                      Lanjutkan Belajar
                    </LinkButton>
                  }
                />
              )
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
                {list.map((c) => (
                  <div key={c.id} className="flex flex-col gap-2.5 rounded-xl border border-line p-3">
                    <CertificatePreview data={toPreview(c)} compact />
                    <p className="line-clamp-2 text-[14px] font-bold text-ink">
                      <Highlight text={c.course?.title ?? ""} query={sp.q} />
                    </p>
                    {c.course?.category && <Badge variant={categoryVariant(c.course.category.name)} className="self-start">{c.course.category.name}</Badge>}
                    <div className="flex items-center justify-between text-xs text-muted">
                      <span>{formatDate(c.issued_at)}</span>
                      <Badge variant="green">{c.final_score !== null ? `${Math.round(Number(c.final_score))} / 100` : "-"}</Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <LinkButton href={`/certificates/${c.id}`} variant="outline" size="sm">
                        View
                      </LinkButton>
                      <a href={`/certificates/${c.id}/download`} className={buttonClass({ variant: "outline", size: "sm" })}>
                        <Download className="size-3.5" /> Download
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-col gap-3">
            {(tab === "in_progress" ? inProgress : notEarned).length === 0 && (
              <EmptyState icon="award" title="Belum ada course di sini" description="Course dengan status ini akan muncul di sini." className="py-12" />
            )}
            {(tab === "in_progress" ? inProgress : notEarned).map((e) => (
              <div key={e.id} className="flex items-center justify-between gap-3 rounded-xl border border-line p-3">
                <div>
                  <p className="text-[14px] font-semibold text-ink">{e.course!.title}</p>
                  <p className="text-xs text-muted">{Math.round(Number(e.progress_percent))}% complete — finish the course to earn the certificate</p>
                </div>
                <LinkButton href={`/courses/${e.course!.slug}`} variant="outline" size="sm">
                  Continue
                </LinkButton>
              </div>
            ))}
          </div>
        )}
      </Card>
    </PageLayout>
  );
}

function Mini({ icon, value, label }: { icon: React.ReactNode; value: number; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-lg border border-line p-2">
      {icon}
      <p className="text-base font-bold text-ink">{value}</p>
      <p className="text-[11px] text-muted">{label}</p>
    </div>
  );
}
