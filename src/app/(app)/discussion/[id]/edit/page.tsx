import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { DiscussionForm } from "@/components/discussion/DiscussionForm";
import { Flash } from "@/components/ui/Flash";
import { PageHeader } from "@/components/ui/PageHeader";
import { isStaff, requireUser } from "@/lib/auth";
import { getCatalog } from "@/lib/data/courses";
import { createClient } from "@/lib/supabase/server";
import { updateDiscussion } from "../../actions";

export const metadata: Metadata = { title: "Edit Discussion" };

export default async function EditDiscussion({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const { user, profile } = await requireUser();
  const supabase = await createClient();
  const [{ data }, courses] = await Promise.all([
    supabase.from("discussions").select("id, title, body, type, course_id, tags, author_id").eq("id", id).maybeSingle(),
    getCatalog(),
  ]);
  if (!data) notFound();
  if (data.author_id !== user.id && !isStaff(profile.role)) redirect(`/discussion/${id}`);
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
      <PageHeader title="Edit Discussion" crumbs={[{ label: "Discussion", href: "/discussion" }, { label: data.title, href: `/discussion/${id}` }, { label: "Edit" }]} banner={false} />
      <Flash error={sp.error} />
      <DiscussionForm action={updateDiscussion} courses={courses} initial={data} cancelHref={`/discussion/${id}`} />
    </div>
  );
}
