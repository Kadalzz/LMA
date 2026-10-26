import type { Metadata } from "next";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Masuk" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; reason?: string }> }) {
  const { next, reason } = await searchParams;
  return (
    <LoginForm
      next={next ?? "/dashboard"}
      notice={reason === "inactive" ? "Akun kamu sedang dinonaktifkan. Hubungi Admin HR untuk mengaktifkannya kembali." : undefined}
    />
  );
}
