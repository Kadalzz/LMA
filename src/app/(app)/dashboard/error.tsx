"use client";

import { RouteError } from "@/components/ui/ErrorState";
import { WelcomeBanner } from "@/components/learner/WelcomeBanner";

export default function DashboardError(props: { error: Error & { digest?: string }; reset: () => void }) {
  return <RouteError {...props} header={<WelcomeBanner />} backHref={null} />;
}
