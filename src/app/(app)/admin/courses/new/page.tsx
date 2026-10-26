import type { Metadata } from "next";
import { CourseForm } from "@/components/admin/CourseForm";
import { Flash } from "@/components/ui/Flash";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireRole } from "@/lib/auth";
import { getStaff } from "@/lib/data/admin";
import { getCategories } from "@/lib/data/courses";
import { getSettings } from "@/lib/settings";
import { saveCourse } from "../actions";

export const metadata: Metadata = { title: "Create Course" };

export default async function NewCoursePage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  const { user } = await requireRole(["admin", "instructor"]);
  const [categories, staff, settings] = await Promise.all([getCategories(), getStaff(), getSettings()]);
  const defaultCategory = categories.find((c) => c.slug === settings.defaults.course_category)?.id;
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
      <PageHeader title="Create Course" crumbs={[{ label: "Course Management", href: "/admin/courses" }, { label: "Create" }]} banner={false} />
      <Flash error={sp.error} />
      <CourseForm action={saveCourse} initial={{ category_id: defaultCategory, instructor_id: user.id }} categories={categories} staff={staff} />
    </div>
  );
}
