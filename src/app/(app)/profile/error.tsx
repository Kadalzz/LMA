"use client";

import { RouteError } from "@/components/ui/ErrorState";
import { PageHeader } from "@/components/ui/PageHeader";

export default function ProfileError(props: { error: Error & { digest?: string }; reset: () => void }) {
  return <RouteError {...props} header={<PageHeader title="Profil Saya" description="Kelola informasi pribadi, keamanan akun, dan lihat pencapaian belajarmu." />} />;
}
