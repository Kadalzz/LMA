import type { Metadata } from "next";
import { DiscussionForm } from "@/components/discussion/DiscussionForm";
import { Flash } from "@/components/ui/Flash";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireUser } from "@/lib/auth";
import { getCatalog } from "@/lib/data/courses";
import { createDiscussion } from "../actions";

export const metadata: Metadata = { title: "New Discussion" };

export default async function NewDiscussion({ searchParams }: { searchParams: Promise<{ type?: string; error?: string }> }) {
  const sp = await searchParams;
  await requireUser();
  const courses = await getCatalog();
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
      <PageHeader title="New Discussion" crumbs={[{ label: "Discussion", href: "/discussion" }, { label: "New" }]} banner={false} />
      <Flash error={sp.error} />
      <DiscussionForm action={createDiscussion} courses={courses} initial={{ type: sp.type }} cancelHref="/discussion" />
    </div>
  );
}
