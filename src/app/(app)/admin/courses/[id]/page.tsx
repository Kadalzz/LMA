import type { Metadata } from "next";
import { ExternalLink } from "lucide-react";
import { CourseTabs } from "@/components/admin/AdminTabs";
import { CourseForm } from "@/components/admin/CourseForm";
import { LinkButton } from "@/components/ui/Button";
import { Flash } from "@/components/ui/Flash";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireRole } from "@/lib/auth";
import { getAdminCourse, getStaff } from "@/lib/data/admin";
import { getCategories } from "@/lib/data/courses";
import { saveCourse } from "../actions";

export const metadata: Metadata = { title: "Edit Course" };

export default async function EditCoursePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  await requireRole(["admin", "instructor"]);
  const [course, categories, staff] = await Promise.all([getAdminCourse(id), getCategories(), getStaff()]);
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <PageHeader
        title={course.title}
        crumbs={[{ label: "Course Management", href: "/admin/courses" }, { label: course.title }]}
        banner={false}
        actions={
          <LinkButton href={`/courses/${course.slug}`} variant="outline" target="_blank">
            <ExternalLink className="size-4" /> Preview
          </LinkButton>
        }
      />
      <CourseTabs id={id} active="details" />
      <Flash ok={sp.ok} error={sp.error} />
      <CourseForm action={saveCourse} initial={course} categories={categories} staff={staff} />
    </div>
  );
}
