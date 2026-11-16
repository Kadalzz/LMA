"use client";

import { RouteError } from "@/components/ui/ErrorState";
import { PageHeader } from "@/components/ui/PageHeader";

export default function CalendarError(props: { error: Error & { digest?: string }; reset: () => void }) {
  return <RouteError {...props} header={<PageHeader title="Calendar" description="View your learning schedule including live sessions, deadlines, and important events." />} />;
}
