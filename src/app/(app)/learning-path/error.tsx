"use client";

import { RouteError } from "@/components/ui/ErrorState";
import { PageHeader } from "@/components/ui/PageHeader";

export default function LearningPathError(props: { error: Error & { digest?: string }; reset: () => void }) {
  return <RouteError {...props} header={<PageHeader title="Learning Path" description="Structured learning journey to build your skills step by step." plain />} />;
}
