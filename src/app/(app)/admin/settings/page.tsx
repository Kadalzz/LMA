import type { Metadata } from "next";
import Link from "next/link";
import { Bell, BookOpen, Database, Download, Link2, Palette, Settings, ShieldCheck, Trash2, Users } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { LinkButton, buttonClass } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { ConfirmSubmit, Field, SelectField, SubmitButton, TextareaField, Toggle } from "@/components/ui/Form";
import { LogoMark } from "@/components/ui/Logo";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireRole } from "@/lib/auth";
import { getCategories } from "@/lib/data/courses";
import { getSettings } from "@/lib/settings";
import { isAdminApiConfigured } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { ROLE_LABEL, type Role } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";
import { createAnnouncement, deleteAnnouncement, resetBranding, saveSettings } from "./actions";

export const metadata: Metadata = { title: "Settings" };

const TABS = [
  { key: "general", label: "General", icon: Settings },
  { key: "users", label: "Users & Roles", icon: Users },
  { key: "learning", label: "Learning & Content", icon: BookOpen },
  { key: "notifications", label: "Notifications", icon: Bell },
  { key: "appearance", label: "Appearance", icon: Palette },
  { key: "integrations", label: "Integrations", icon: Link2 },
  { key: "security", label: "Security", icon: ShieldCheck },
  { key: "system", label: "System", icon: Database },
] as const;

type Tab = (typeof TABS)[number]["key"];

const EMAIL_LABELS: Record<string, string> = {
  new_enrollment: "New Course Enrollment",
  assignment_due: "Assignment Due Reminder",
  quiz_result: "Quiz Result Notification",
  certificate: "Certificate Issuance",
  announcement: "System Announcement",
};

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ tab?: Tab; ok?: string; error?: string }> }) {
  const sp = await searchParams;
  const tab: Tab = TABS.some((t) => t.key === sp.tab) ? sp.tab! : "general";
  await requireRole(["admin"]);
  const supabase = await createClient();
  const [s, categories, { data: announcements }, { data: roles }] = await Promise.all([
    getSettings(),
    getCategories(),
    supabase.from("announcements").select("id, title, body, category, created_at").order("created_at", { ascending: false }).limit(20),
    supabase.from("profiles").select("role"),
  ]);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Settings" description="Manage system configuration, users, learning settings, and preferences." plain />
      <nav className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-8">
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <Link
              key={t.key}
              href={`/admin/settings?tab=${t.key}`}
              className={cn(
                "flex h-11 items-center justify-center gap-2 rounded-lg border text-[13px] font-semibold",
                tab === t.key ? "border-primary bg-primary text-white" : "border-line bg-white text-ink hover:border-primary",
              )}
            >
              <Icon className="size-4" /> {t.label}
            </Link>
          );
        })}
      </nav>

      {tab === "general" && (
        <div className="grid gap-4 xl:grid-cols-2">
          <Card className="flex flex-col gap-4">
            <CardHeader title="Organization Profile" />
            <div className="flex items-center gap-4 rounded-lg border border-line p-4">
              <LogoMark size={64} />
              <div>
                <p className="text-2xl font-extrabold text-navy">LMA</p>
                <p className="text-xs text-muted">{s.organization.name} · Learning Management System</p>
              </div>
            </div>
            <form action={saveSettings} className="grid gap-4 md:grid-cols-2">
              <input type="hidden" name="_key" value="organization" />
              <input type="hidden" name="_tab" value="general" />
              <Field label="Organization name" name="name" defaultValue={s.organization.name} className="md:col-span-2" />
              <Field label="Website" name="website" defaultValue={s.organization.website} />
              <Field label="Email" name="email" type="email" defaultValue={s.organization.email} />
              <Field label="Address" name="address" defaultValue={s.organization.address} className="md:col-span-2" />
              <div className="md:col-span-2">
                <SubmitButton>Save Organization</SubmitButton>
              </div>
            </form>
          </Card>
          <Card className="flex flex-col gap-4">
            <CardHeader title="System Preferences" />
            <form action={saveSettings} className="flex flex-col gap-4">
              <input type="hidden" name="_key" value="preferences" />
              <input type="hidden" name="_tab" value="general" />
              <SelectField label="Language" name="language" defaultValue={s.preferences.language} options={[{ value: "en-US", label: "English (US)" }, { value: "id-ID", label: "Bahasa Indonesia" }]} />
              <SelectField label="Timezone" name="timezone" defaultValue={s.preferences.timezone} options={[{ value: "Asia/Jakarta", label: "(GMT+07:00) Jakarta" }, { value: "Asia/Makassar", label: "(GMT+08:00) Makassar" }, { value: "Asia/Jayapura", label: "(GMT+09:00) Jayapura" }]} />
              <SelectField label="Items per page" name="items_per_page" defaultValue={String(s.preferences.items_per_page)} options={["8", "10", "20", "50"].map((v) => ({ value: v, label: `${v} items` }))} />
              <Toggle label="Enable guest access" description="Allow non-registered users to view certain content." name="guest_access" defaultChecked={s.preferences.guest_access} />
              <Toggle label="Maintenance mode" description="Temporarily disable access for everyone except administrators." name="maintenance_mode" defaultChecked={s.preferences.maintenance_mode} />
              <SubmitButton className="self-end">Save Changes</SubmitButton>
            </form>
          </Card>
        </div>
      )}

      {tab === "users" && (
        <Card className="flex flex-col gap-4">
          <CardHeader title="Users & Roles" />
          <div className="grid gap-3 md:grid-cols-3">
            {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
              <div key={r} className="rounded-lg border border-line p-4">
                <p className="text-2xl font-bold text-ink">{(roles ?? []).filter((x) => x.role === r).length}</p>
                <p className="text-[13px] font-semibold text-ink">{ROLE_LABEL[r]}</p>
                <p className="mt-1 text-xs text-muted">
                  {r === "learner" && "Access all learner menus: courses, assignments, quizzes, certificates."}
                  {r === "instructor" && "Learner access + Course Management and Reports & Analytics."}
                  {r === "admin" && "Full access including User Management and Settings."}
                </p>
              </div>
            ))}
          </div>
          <form action={saveSettings} className="flex flex-wrap items-end gap-3">
            <input type="hidden" name="_key" value="defaults" />
            <input type="hidden" name="_tab" value="users" />
            <SelectField label="Default role for new users" name="user_role" defaultValue={s.defaults.user_role} options={(Object.keys(ROLE_LABEL) as Role[]).map((r) => ({ value: r, label: ROLE_LABEL[r] }))} className="min-w-60" />
            <SubmitButton>Save</SubmitButton>
            <LinkButton href="/admin/users" variant="outline">
              Open User Management
            </LinkButton>
          </form>
        </Card>
      )}

      {tab === "learning" && (
        <Card className="flex flex-col gap-4">
          <CardHeader title="Default Settings" />
          <form action={saveSettings} className="grid gap-4 md:grid-cols-2">
            <input type="hidden" name="_key" value="defaults" />
            <input type="hidden" name="_tab" value="learning" />
            <SelectField label="Default course visibility" name="course_visibility" defaultValue={s.defaults.course_visibility} options={[{ value: "private", label: "Private (Invitation Only)" }, { value: "public", label: "Public (All Employees)" }]} />
            <SelectField label="Default enrollment type" name="enrollment_type" defaultValue={s.defaults.enrollment_type} options={[{ value: "self", label: "Self Enrollment" }, { value: "assigned", label: "Assigned by Admin" }]} />
            <SelectField label="Default course category" name="course_category" defaultValue={s.defaults.course_category} options={categories.map((c) => ({ value: c.slug, label: c.name }))} />
            <div className="flex items-end">
              <Toggle label="Issue certificates on completion" name="certificate_enabled" defaultChecked={s.defaults.certificate_enabled} />
            </div>
            <div className="md:col-span-2">
              <SubmitButton>Save Changes</SubmitButton>
            </div>
          </form>
        </Card>
      )}

      {tab === "notifications" && (
        <div className="grid gap-4 xl:grid-cols-2">
          <Card className="flex flex-col gap-4">
            <CardHeader title="Email Notifications" />
            <form action={saveSettings} className="flex flex-col gap-4">
              <input type="hidden" name="_key" value="email_notifications" />
              <input type="hidden" name="_tab" value="notifications" />
              {Object.entries(EMAIL_LABELS).map(([k, label]) => (
                <Toggle key={k} label={label} name={k} defaultChecked={s.email_notifications[k] ?? true} />
              ))}
              <p className="text-xs text-muted">In-app notifications are always sent. Email delivery requires an SMTP provider configured in Supabase.</p>
              <SubmitButton className="self-end">Save Changes</SubmitButton>
            </form>
          </Card>
          <Card className="flex flex-col gap-4">
            <CardHeader title="Announcements" />
            <form action={createAnnouncement} className="flex flex-col gap-3">
              <Field label="Title" name="title" required />
              <TextareaField label="Message" name="body" rows={3} required />
              <SelectField label="Type" name="category" options={[{ value: "news", label: "News" }, { value: "maintenance", label: "Maintenance" }, { value: "achievement", label: "Achievement" }]} />
              <SubmitButton className="self-end">Publish Announcement</SubmitButton>
            </form>
            <div className="flex flex-col gap-2 border-t border-line pt-3">
              {(announcements ?? []).map((a) => (
                <div key={a.id} className="flex items-start gap-3 rounded-lg border border-line p-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold text-ink">
                      {a.title} <Badge variant="gray" className="ml-1">{a.category}</Badge>
                    </p>
                    <p className="text-xs text-muted">{a.body}</p>
                    <p className="text-[11px] text-muted">{formatDate(a.created_at)}</p>
                  </div>
                  <form action={deleteAnnouncement}>
                    <input type="hidden" name="id" value={a.id} />
                    <ConfirmSubmit variant="link" title="Hapus pengumuman ini?" message="Pengumuman akan hilang dari dashboard semua pengguna." className="text-muted hover:text-danger">
                      <Trash2 className="size-4" />
                    </ConfirmSubmit>
                  </form>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === "appearance" && (
        <Card className="flex flex-col gap-4">
          <CardHeader title="Appearance & Branding" />
          <form action={saveSettings} className="grid gap-4 md:grid-cols-2">
            <input type="hidden" name="_key" value="branding" />
            <input type="hidden" name="_tab" value="appearance" />
            <ColorField label="Primary color" name="primary_color" value={s.branding.primary_color} />
            <ColorField label="Secondary color" name="secondary_color" value={s.branding.secondary_color} />
            <div className="flex gap-2 md:col-span-2">
              <SubmitButton>Save Branding</SubmitButton>
            </div>
          </form>
          <form action={resetBranding}>
            <ConfirmSubmit variant="link" tone="warning" title="Kembalikan warna default?" message="Warna brand akan kembali ke warna default LMA." confirmLabel="Ya, Kembalikan" className="text-primary">
              Reset to default colors
            </ConfirmSubmit>
          </form>
          <p className="text-xs text-muted">Colors apply to buttons, links, highlights and the active menu across the app.</p>
        </Card>
      )}

      {tab === "integrations" && (
        <div className="grid gap-4 md:grid-cols-3">
          <Integration title="Supabase" text="Database, Authentication, Storage and Row Level Security." status="Connected" ok />
          <Integration title="Supabase Admin API" text="Required to create, invite, import and delete users." status={isAdminApiConfigured ? "Connected" : "Service role key missing"} ok={isAdminApiConfigured} />
          <Integration title="GitHub" text="Source code and version control for the LMS." status="Repository" ok />
        </div>
      )}

      {tab === "security" && (
        <Card className="flex flex-col gap-3">
          <CardHeader title="Security & Data Protection" />
          {[
            "Row Level Security is enabled on every table — users can only read and change data they are allowed to.",
            "Quiz answer keys are never sent to the browser; scoring happens in the database.",
            "Learners cannot change their own role, grades or quiz scores.",
            "Uploaded submissions are private to the learner and staff; course files are only available to signed-in users.",
            "Inactive users are signed out automatically and blocked from signing in.",
          ].map((t) => (
            <p key={t} className="flex items-start gap-2 text-[13px] text-ink">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" /> {t}
            </p>
          ))}
        </Card>
      )}

      {tab === "system" && (
        <Card className="flex flex-col gap-3">
          <CardHeader title="Data Management" />
          <DataRow title="Export Users" text="Download user data in CSV format." href="/admin/users/export" label="Export" />
          <DataRow title="Export Course Data" text="Download course data in CSV format." href="/admin/courses/export" label="Export" />
          <DataRow title="Export Learning Report" text="Enrollments, progress and completions in CSV format." href="/admin/reports/export" label="Export" />
          <DataRow title="Backup System Data" text="Download a JSON backup of courses, users, enrollments and results." href="/admin/settings/backup" label="Backup" />
        </Card>
      )}
    </div>
  );
}

function ColorField({ label, name, value }: { label: string; name: string; value: string }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium text-ink">{label}</span>
      <span className="flex items-center gap-3 rounded-lg border border-line px-3 py-2">
        <span className="size-6 rounded-md border border-line" style={{ background: value }} />
        <input name={name} defaultValue={value} pattern="#[0-9a-fA-F]{6}" className="flex-1 text-[13px] uppercase text-ink outline-none" />
      </span>
    </label>
  );
}

function Integration({ title, text, status, ok }: { title: string; text: string; status: string; ok: boolean }) {
  return (
    <Card className="flex flex-col gap-2">
      <p className="text-[15px] font-bold text-ink">{title}</p>
      <p className="text-[13px] text-muted">{text}</p>
      <Badge variant={ok ? "green" : "orange"} className="self-start">
        {status}
      </Badge>
    </Card>
  );
}

function DataRow({ title, text, href, label }: { title: string; text: string; href: string; label: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-line p-3">
      <div>
        <p className="text-[14px] font-semibold text-ink">{title}</p>
        <p className="text-xs text-muted">{text}</p>
      </div>
      <a href={href} className={buttonClass({ variant: "outline" })}>
        <Download className="size-4" /> {label}
      </a>
    </div>
  );
}
