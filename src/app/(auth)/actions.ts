"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type LoginState =
  | { error?: string; fieldErrors?: { email?: string; password?: string }; email?: string }
  | undefined;

export type ResetRequestState = { error?: string; sentTo?: string; sentAt?: number } | undefined;

export type NewPasswordState = { error?: string; fieldErrors?: { password?: string; confirm?: string } } | undefined;

function safeNext(value: FormDataEntryValue | null) {
  const next = String(value ?? "");
  return next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  const fieldErrors: NonNullable<LoginState>["fieldErrors"] = {};
  if (!email) fieldErrors.email = "Email wajib diisi.";
  if (!password) fieldErrors.password = "Password wajib diisi.";
  if (fieldErrors.email || fieldErrors.password) return { fieldErrors, email };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    const invalid = error.message === "Invalid login credentials";
    return {
      email,
      error: invalid ? "Email atau password salah." : error.message,
      fieldErrors: invalid ? { email: "", password: "Password salah." } : undefined,
    };
  }

  redirect(safeNext(formData.get("next")));
}

export async function requestPasswordReset(_prev: ResetRequestState, formData: FormData): Promise<ResetRequestState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { error: "Email wajib diisi." };

  const origin = (await headers()).get("origin") ?? "";
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/callback?next=/reset-password`,
  });
  if (error) return { error: error.message };

  return { sentTo: email, sentAt: Date.now() };
}

export async function updatePassword(_prev: NewPasswordState, formData: FormData): Promise<NewPasswordState> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (password.length < 8) return { fieldErrors: { password: "Password minimal 8 karakter." } };
  if (password !== confirm) return { fieldErrors: { confirm: "Konfirmasi password tidak sama." } };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.message };

  redirect("/dashboard");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
