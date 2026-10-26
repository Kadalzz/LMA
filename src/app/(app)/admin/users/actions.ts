"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createAdminClient, isAdminApiConfigured } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { Role } from "@/lib/types";

const ROLES: Role[] = ["learner", "instructor", "admin"];

function parseRole(value: FormDataEntryValue | null): Role {
  const r = String(value ?? "learner") as Role;
  return ROLES.includes(r) ? r : "learner";
}

async function createAccount(input: { email: string; full_name: string; role: Role; department: string | null; password?: string }) {
  const admin = createAdminClient();
  const origin = (await headers()).get("origin") ?? "";
  const meta = { full_name: input.full_name };
  const { data, error } = input.password
    ? await admin.auth.admin.createUser({ email: input.email, password: input.password, email_confirm: true, user_metadata: meta })
    : await admin.auth.admin.inviteUserByEmail(input.email, { data: meta, redirectTo: `${origin}/auth/callback?next=/reset-password` });
  if (error || !data.user) return error?.message ?? "Failed to create user.";
  await admin.from("profiles").update({ full_name: input.full_name, role: input.role, department: input.department }).eq("id", data.user.id);
  return null;
}

export async function createUser(formData: FormData) {
  await requireRole(["admin"]);
  if (!isAdminApiConfigured) redirect(`/admin/users/new?error=${encodeURIComponent("SUPABASE_SERVICE_ROLE_KEY is not configured.")}`);
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const full_name = String(formData.get("full_name") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const mode = String(formData.get("mode") ?? "password");
  if (!email || !full_name) redirect(`/admin/users/new?error=${encodeURIComponent("Name and email are required.")}`);
  if (mode === "password" && password.length < 8) redirect(`/admin/users/new?error=${encodeURIComponent("Password must be at least 8 characters.")}`);
  const err = await createAccount({
    email,
    full_name,
    role: parseRole(formData.get("role")),
    department: String(formData.get("department") ?? "").trim() || null,
    password: mode === "password" ? password : undefined,
  });
  if (err) redirect(`/admin/users/new?error=${encodeURIComponent(err)}`);
  revalidatePath("/admin/users");
  redirect(`/admin/users?ok=${encodeURIComponent(mode === "invite" ? `Invitation sent to ${email}.` : `User ${email} created.`)}`);
}

export async function updateUser(formData: FormData) {
  await requireRole(["admin"]);
  const id = String(formData.get("id"));
  const isActive = formData.get("is_active") === "on";
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: String(formData.get("full_name") ?? "").trim(),
      department: String(formData.get("department") ?? "").trim() || null,
      role: parseRole(formData.get("role")),
      is_active: isActive,
    })
    .eq("id", id);
  if (!error && isAdminApiConfigured) {
    await createAdminClient().auth.admin.updateUserById(id, { ban_duration: isActive ? "none" : "876000h" });
  }
  revalidatePath("/admin/users");
  redirect(error ? `/admin/users/${id}?error=${encodeURIComponent(error.message)}` : `/admin/users?ok=${encodeURIComponent("User updated.")}`);
}

export async function setUserActive(formData: FormData) {
  await requireRole(["admin"]);
  const id = String(formData.get("id"));
  const active = formData.get("value") === "true";
  const supabase = await createClient();
  await supabase.from("profiles").update({ is_active: active }).eq("id", id);
  if (isAdminApiConfigured) await createAdminClient().auth.admin.updateUserById(id, { ban_duration: active ? "none" : "876000h" });
  revalidatePath("/admin/users");
}

export async function sendPasswordReset(formData: FormData) {
  await requireRole(["admin"]);
  const id = String(formData.get("id"));
  const email = String(formData.get("email"));
  const origin = (await headers()).get("origin") ?? "";
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/auth/callback?next=/reset-password` });
  redirect(`/admin/users/${id}?${error ? `error=${encodeURIComponent(error.message)}` : `ok=${encodeURIComponent(`Reset link sent to ${email}.`)}`}`);
}

export async function deleteUser(formData: FormData) {
  const { user } = await requireRole(["admin"]);
  const id = String(formData.get("id"));
  if (id === user.id) redirect(`/admin/users/${id}?error=${encodeURIComponent("You cannot delete your own account.")}`);
  if (!isAdminApiConfigured) redirect(`/admin/users/${id}?error=${encodeURIComponent("SUPABASE_SERVICE_ROLE_KEY is not configured.")}`);
  const { error } = await createAdminClient().auth.admin.deleteUser(id);
  revalidatePath("/admin/users");
  redirect(error ? `/admin/users/${id}?error=${encodeURIComponent(error.message)}` : `/admin/users?ok=${encodeURIComponent("User deleted.")}`);
}

function parseCsv(text: string) {
  const lines = text.replace(/\r/g, "").split("\n").filter((l) => l.trim());
  const header = lines.shift()?.split(",").map((h) => h.trim().toLowerCase()) ?? [];
  return lines.map((line) => {
    const cols = line.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
    return Object.fromEntries(header.map((h, i) => [h, cols[i] ?? ""])) as Record<string, string>;
  });
}

export async function importUsers(formData: FormData) {
  await requireRole(["admin"]);
  if (!isAdminApiConfigured) redirect(`/admin/users/import?error=${encodeURIComponent("SUPABASE_SERVICE_ROLE_KEY is not configured.")}`);
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) redirect(`/admin/users/import?error=${encodeURIComponent("Choose a CSV file.")}`);
  const rows = parseCsv(await file.text());
  let created = 0;
  const failed: string[] = [];
  for (const r of rows) {
    if (!r.email) continue;
    const err = await createAccount({
      email: r.email.toLowerCase(),
      full_name: r.full_name || r.name || r.email.split("@")[0]!,
      role: parseRole(r.role),
      department: r.department || null,
      password: r.password || undefined,
    });
    if (err) failed.push(`${r.email} (${err})`);
    else created++;
  }
  revalidatePath("/admin/users");
  const msg = `${created} users imported.${failed.length ? ` Failed: ${failed.slice(0, 5).join("; ")}` : ""}`;
  redirect(`/admin/users?${failed.length && !created ? "error" : "ok"}=${encodeURIComponent(msg)}`);
}
