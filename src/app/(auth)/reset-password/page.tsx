import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { ResetPasswordForm } from "./ResetPasswordForm";

export const metadata: Metadata = { title: "Buat Password Baru" };

export default async function ResetPasswordPage() {
  await requireUser();
  return <ResetPasswordForm />;
}
