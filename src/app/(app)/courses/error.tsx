"use client";

import { RouteError } from "@/components/ui/ErrorState";
import { PageHeader } from "@/components/ui/PageHeader";

export default function CoursesError(props: { error: Error & { digest?: string }; reset: () => void }) {
  return <RouteError {...props} header={<PageHeader title="Courses" description="Explore our learning resources to develop your skills and knowledge." />} />;
}
