import type { Metadata } from "next";
import Link from "next/link";
import { EditProfileModal, PasswordModal } from "@/components/learner/ProfileForms";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { LibIcon, type LibIconName } from "@/components/ui/Icon";
import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { requireUser } from "@/lib/auth";
import { getMyCertificates } from "@/lib/data/certificates";
import { getEnrollments, getLearningMinutes } from "@/lib/data/learner";
import { createClient } from "@/lib/supabase/server";
import { ROLE_LABEL } from "@/lib/types";
import { cn, formatDate, formatDuration, relativeTime } from "@/lib/utils";
import { changePassword, updateProfile } from "./actions";

export const metadata: Metadata = { title: "Profil Saya" };

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const { edit } = await searchParams;
  const { user, profile } = await requireUser();
  const supabase = await createClient();
  const [enrollments, minutes, certificates, { data: attempts }] = await Promise.all([
    getEnrollments(user.id),
    getLearningMinutes(user.id),
    getMyCertificates(user.id),
    supabase.from("quiz_attempts").select("score").eq("user_id", user.id).not("submitted_at", "is", null),
  ]);
  const completed = enrollments.filter((e) => e.status === "completed");
  const scores = (attempts ?? []).map((a) => Number(a.score));
  const avg = scores.length ? Math.round(scores.reduce((s, v) => s + v, 0) / scores.length) : null;
  const inProgress = enrollments.filter((e) => e.status !== "completed").slice(0, 3);
  const activity = [
    ...certificates.map((c) => ({ key: `c-${c.id}`, icon: "award" as const, tone: "bg-purple-light text-purple", text: `Mendapat sertifikat ${c.course?.title ?? ""}`, at: c.issued_at })),
    ...completed.filter((e) => e.completed_at).map((e) => ({ key: `e-${e.id}`, icon: "check" as const, tone: "bg-success-light text-success", text: `Menyelesaikan ${e.course!.title}`, at: e.completed_at! })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 4);

  return (
    <PageLayout
      header={<PageHeader title="Profil Saya" description="Kelola informasi pribadi, keamanan akun, dan lihat pencapaian belajarmu." />}
      aside={
        <>
          <Card className="flex flex-col gap-3">
            <CardHeader title="Progres Belajar" size="md" />
            {inProgress.length === 0 && <p className="text-[13px] text-muted">Tidak ada course yang sedang berjalan.</p>}
            {inProgress.map((e) => (
              <div key={e.id} className="flex flex-col gap-1.5">
                <div className="flex justify-between gap-2 text-xs">
                  <span className="truncate text-ink">{e.course!.title}</span>
                  <span className="font-semibold text-ink">{Math.round(Number(e.progress_percent))}%</span>
                </div>
                <ProgressBar value={Number(e.progress_percent)} />
              </div>
            ))}
          </Card>
          <Card className="flex flex-col gap-3">
            <CardHeader title="Aktivitas Terakhir" size="md" />
            {activity.length === 0 && <p className="text-[13px] text-muted">Belum ada aktivitas.</p>}
            {activity.map((a) => (
              <div key={a.key} className="flex items-start gap-3">
                <span className={cn("grid size-7 shrink-0 place-items-center rounded-md", a.tone)}>
                  <LibIcon name={a.icon} size={14} />
                </span>
                <div>
                  <p className="text-[13px] text-navy-dark">{a.text}</p>
                  <p className="text-[11px] text-muted">{relativeTime(a.at)}</p>
                </div>
              </div>
            ))}
          </Card>
        </>
      }
    >
      <Card className="flex flex-col gap-5 md:flex-row md:items-center">
        <Avatar name={profile.full_name} src={profile.avatar_url} className="size-24 shrink-0 text-3xl" />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-2xl font-bold text-navy-dark">{profile.full_name}</h2>
            <Badge variant="blue">{ROLE_LABEL[profile.role]}</Badge>
            <Badge variant={profile.is_active ? "green" : "gray"}>● {profile.is_active ? "Aktif" : "Nonaktif"}</Badge>
          </div>
          {profile.department && <p className="text-[13px] text-muted">{profile.department}</p>}
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-ink">
            <span className="flex items-center gap-1.5">
              <LibIcon name="mail" size={14} /> {profile.email}
            </span>
            <span className="flex items-center gap-1.5">
              <LibIcon name="calendar" size={14} /> Bergabung {formatDate(profile.created_at)}
            </span>
          </div>
        </div>
        <div className="flex shrink-0 flex-col gap-2.5 md:w-[180px]">
          <LinkButton href="/profile?edit=profile" scroll={false} className="h-10">
            Edit Profil
          </LinkButton>
          <LinkButton href="/profile?edit=password" scroll={false} variant="outline" className="h-10">
            Ganti Password
          </LinkButton>
        </div>
      </Card>
      <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">
        <Stat icon="graduation" tone="bg-success" labelTone="text-success" value={completed.length} label="Course Selesai" caption={`Dari ${enrollments.length} course diikuti`} />
        <Stat
          icon="award"
          tone="bg-purple"
          labelTone="text-purple"
          value={certificates.length}
          label="Sertifikat"
          caption={certificates[0] ? `Terakhir: ${formatDate(certificates[0].issued_at)}` : "Belum ada sertifikat"}
        />
        <Stat icon="clock" tone="bg-accent" labelTone="text-accent" value={formatDuration(minutes.total)} label="Jam Belajar" caption={`Bulan ini: ${formatDuration(minutes.month)}`} />
        <Stat icon="star" tone="bg-primary" labelTone="text-primary" value={avg ?? "-"} label="Rata-rata Nilai" caption="Quiz" />
      </div>
      <Card className="flex flex-col gap-4">
        <CardHeader title="Informasi Pribadi" />
        <dl className="grid gap-x-6 gap-y-0 sm:grid-cols-2">
          <Info label="Nama Lengkap" value={profile.full_name} />
          <Info label="Email" value={profile.email} />
          <Info label="Departemen" value={profile.department ?? "-"} />
          <Info label="Role" value={ROLE_LABEL[profile.role]} />
          <Info label="Bergabung sejak" value={formatDate(profile.created_at)} />
          <div className="flex flex-col gap-1 border-b border-line py-3">
            <dt className="text-xs text-muted">Notifikasi</dt>
            <dd>
              <Link href="/notifications" className="text-[13px] font-medium text-primary hover:underline">
                Lihat semua notifikasi
              </Link>
            </dd>
          </div>
        </dl>
      </Card>
      {edit === "profile" && <EditProfileModal action={updateProfile} profile={profile} closeHref="/profile" />}
      {edit === "password" && <PasswordModal action={changePassword} closeHref="/profile" />}
    </PageLayout>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 border-b border-line py-3">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="text-[13px] font-medium text-navy-dark">{value}</dd>
    </div>
  );
}

function Stat({
  icon,
  tone,
  labelTone,
  value,
  label,
  caption,
}: {
  icon: LibIconName;
  tone: string;
  labelTone: string;
  value: React.ReactNode;
  label: string;
  caption: string;
}) {
  return (
    <div className="flex items-center gap-3.5 rounded-xl border border-line bg-white p-4">
      <span className={cn("grid size-12 shrink-0 place-items-center rounded-xl text-white", tone)}>
        <LibIcon name={icon} size={24} />
      </span>
      <div className="min-w-0">
        <p className="text-2xl font-bold text-ink">{value}</p>
        <p className={cn("text-sm font-semibold", labelTone)}>{label}</p>
        <p className="truncate text-[11px] text-muted">{caption}</p>
      </div>
    </div>
  );
}
