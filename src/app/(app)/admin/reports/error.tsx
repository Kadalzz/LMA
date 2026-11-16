"use client";

import { RouteError } from "@/components/ui/ErrorState";
import { PageHeader } from "@/components/ui/PageHeader";

export default function AdminReportsError(props: { error: Error & { digest?: string }; reset: () => void }) {
  return <RouteError {...props} header={<PageHeader title="Reports &amp; Analytics" description="Monitor learning progress, engagement, and outcomes with detailed reports and insights." />} />;
}
