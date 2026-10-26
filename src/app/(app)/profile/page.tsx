import type { Metadata } from "next";
import { Award, BookOpen, Clock, Mail, ShieldCheck } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { Field, SubmitButton } from "@/components/ui/Form";
import { Flash } from "@/components/ui/Flash";
import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { requireUser } from "@/lib/auth";
import { getCertificateCount, getEnrollments, getLearningMinutes } from "@/lib/data/learner";
import { ROLE_LABEL } from "@/lib/types";
import { formatDuration } from "@/lib/utils";
import { changePassword, updateProfile } from "./actions";

export const metadata: Metadata = { title: "My Profile" };

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const sp = await searchParams;
  const { user, profile } = await requireUser();
  const [enrollments, minutes, certificates] = await Promise.all([
    getEnrollments(user.id),
    getLearningMinutes(user.id),
    getCertificateCount(user.id),
  ]);

  return (
    <PageLayout
      header={<PageHeader title="My Profile" description="Manage your account information." />}
      aside={
        <Card className="flex flex-col items-center gap-3 text-center">
          <Avatar name={profile.full_name} src={profile.avatar_url} className="size-24 text-3xl" />
          <div>
            <p className="text-lg font-bold text-ink">{profile.full_name}</p>
            <p className="flex items-center justify-center gap-1 text-[13px] text-muted">
              <Mail className="size-3.5" /> {profile.email}
            </p>
          </div>
          <Badge variant="blue">
            <ShieldCheck className="mr-1 size-3.5" /> {ROLE_LABEL[profile.role]}
          </Badge>
          <div className="mt-2 grid w-full grid-cols-3 gap-2 border-t border-line pt-3 text-xs text-muted">
            <span className="flex flex-col items-center gap-1">
              <BookOpen className="size-4 text-primary" />
              <b className="text-base text-ink">{enrollments.length}</b> Courses
            </span>
            <span className="flex flex-col items-center gap-1">
              <Clock className="size-4 text-accent" />
              <b className="text-base text-ink">{formatDuration(minutes.total)}</b> Learning
            </span>
            <span className="flex flex-col items-center gap-1">
              <Award className="size-4 text-purple" />
              <b className="text-base text-ink">{certificates}</b> Certificates
            </span>
          </div>
        </Card>
      }
    >
      <Flash ok={sp.ok} error={sp.error} />
      <Card className="flex flex-col gap-4">
        <CardHeader title="Personal Information" />
        <form action={updateProfile} className="grid gap-4 md:grid-cols-2">
          <Field label="Full name" name="full_name" required defaultValue={profile.full_name} />
          <Field label="Department" name="department" defaultValue={profile.department ?? ""} placeholder="e.g. Engineering" />
          <Field label="Email" name="email" defaultValue={profile.email} disabled hint="Contact the admin to change your email." />
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-ink">Profile photo</span>
            <input type="file" name="avatar" accept="image/*" className="h-10 rounded-lg border border-line px-2 py-1.5 text-[13px] file:mr-3 file:rounded file:border-0 file:bg-primary-light file:px-3 file:py-1 file:text-primary" />
          </label>
          <div className="md:col-span-2">
            <SubmitButton>Save Changes</SubmitButton>
          </div>
        </form>
      </Card>
      <Card className="flex flex-col gap-4">
        <CardHeader title="Change Password" />
        <form action={changePassword} className="grid gap-4 md:grid-cols-2">
          <Field label="New password" name="password" type="password" required minLength={8} autoComplete="new-password" />
          <Field label="Confirm new password" name="confirm" type="password" required minLength={8} autoComplete="new-password" />
          <div className="md:col-span-2">
            <SubmitButton variant="outline">Update Password</SubmitButton>
          </div>
        </form>
      </Card>
    </PageLayout>
  );
}
