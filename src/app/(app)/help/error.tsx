"use client";

import { RouteError } from "@/components/ui/ErrorState";
import { PageHeader } from "@/components/ui/PageHeader";

export default function HelpError(props: { error: Error & { digest?: string }; reset: () => void }) {
  return <RouteError {...props} header={<PageHeader title="Help &amp; Support" description="Get the help you need to make the most of your learning experience." />} />;
}
