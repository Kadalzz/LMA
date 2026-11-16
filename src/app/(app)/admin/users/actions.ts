"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/ui/Form";
import { requireRole } from "@/lib/auth";
import { flash } from "@/lib/flash";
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

const failed = (message: string): FormState => ({
  error: "Data belum tersimpan. Isian kamu tetap aman.",
  toast: { title: "Gagal menyimpan user", message },
  nonce: Date.now(),
});

export async function saveUser(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireRole(["admin"]);
  const id = String(formData.get("id") ?? "");
  const full_name = String(formData.get("full_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const roleValue = String(formData.get("role") ?? "");
  const department = String(formData.get("department") ?? "").trim() || null;
  const mode = String(formData.get("mode") ?? "invite");
  const password = String(formData.get("password") ?? "");

  const fields: Record<string, string> = {};
  if (!full_name) fields.full_name = "Nama lengkap wajib diisi.";
  if (!id && !/^\S+@\S+\.\S+$/.test(email)) fields.email = "Masukkan email yang valid.";
  if (!ROLES.includes(roleValue as Role)) fields.role = "Pilih role pengguna.";
  if (!id && mode === "password" && password.length < 8) fields.password = "Password minimal 8 karakter.";
  if (Object.keys(fields).length) return { fields, nonce: Date.now() };

  const supabase = await createClient();
  if (id) {
    const isActive = formData.get("is_active") === "on";
    const { error } = await supabase.from("profiles").update({ full_name, department, role: roleValue as Role, is_active: isActive }).eq("id", id);
    if (error) return failed("Koneksi ke server terputus. Silakan coba lagi.");
    if (isAdminApiConfigured) await createAdminClient().auth.admin.updateUserById(id, { ban_duration: isActive ? "none" : "876000h" });
    revalidatePath("/admin/users");
    flash("/admin/users", "ok", "User berhasil diperbarui", `Data ${full_name} sudah disimpan.`);
  }

  if (!isAdminApiConfigured) return failed("SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi.");
  const { data: taken } = await supabase.from("profiles").select("id").eq("email", email).maybeSingle();
  if (taken) return { fields: { email: "Email sudah terdaftar. Gunakan email lain." }, nonce: Date.now() };
  const err = await createAccount({ email, full_name, role: roleValue as Role, department, password: mode === "password" ? password : undefined });
  if (err) return failed(err);
  revalidatePath("/admin/users");
  flash(
    "/admin/users",
    "ok",
    "User berhasil ditambahkan",
    mode === "invite" ? `Undangan login sudah dikirim ke ${email}.` : `${full_name} sudah bisa login dengan password sementara.`,
  );
}

export async function setUserActive(formData: FormData) {
  await requireRole(["admin"]);
  const id = String(formData.get("id"));
  const name = String(formData.get("name") ?? "");
  const active = formData.get("value") === "true";
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ is_active: active }).eq("id", id);
  if (error) flash("/admin/users", "error", "Gagal mengubah status user", "Coba lagi beberapa saat lagi.");
  if (isAdminApiConfigured) await createAdminClient().auth.admin.updateUserById(id, { ban_duration: active ? "none" : "876000h" });
  revalidatePath("/admin/users");
  if (active) flash("/admin/users", "ok", "User berhasil diaktifkan", `${name} sudah bisa login kembali.`);
  flash("/admin/users", "ok", "User berhasil dinonaktifkan", `${name} tidak bisa login sampai diaktifkan kembali.`);
}

export async function sendPasswordReset(formData: FormData) {
  await requireRole(["admin"]);
  const id = String(formData.get("id"));
  const email = String(formData.get("email"));
  const origin = (await headers()).get("origin") ?? "";
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/auth/callback?next=/reset-password` });
  if (error) flash(`/admin/users/${id}`, "error", "Gagal mengirim link reset", error.message);
  flash(`/admin/users/${id}`, "ok", "Link reset password terkirim", `Link dikirim ke ${email}.`);
}

export async function deleteUser(formData: FormData) {
  const { user } = await requireRole(["admin"]);
  const id = String(formData.get("id"));
  const name = String(formData.get("name") ?? "");
  if (id === user.id) flash("/admin/users", "error", "Gagal menghapus user", "Kamu tidak bisa menghapus akunmu sendiri.");
  if (!isAdminApiConfigured) flash("/admin/users", "error", "Gagal menghapus user", "SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi.");
  const { error } = await createAdminClient().auth.admin.deleteUser(id);
  revalidatePath("/admin/users");
  if (error) flash("/admin/users", "error", "Gagal menghapus user", error.message);
  flash("/admin/users", "ok", "User berhasil dihapus", `Akun ${name} beserta datanya sudah dihapus.`);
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
  if (!isAdminApiConfigured) flash("/admin/users/import", "error", "Gagal mengimpor user", "SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi.");
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) flash("/admin/users/import", "error", "File CSV belum dipilih", "Pilih file CSV yang akan diimpor.");
  const rows = parseCsv(await file.text());
  let created = 0;
  const rejected: string[] = [];
  for (const r of rows) {
    if (!r.email) continue;
    const err = await createAccount({
      email: r.email.toLowerCase(),
      full_name: r.full_name || r.name || r.email.split("@")[0]!,
      role: parseRole(r.role),
      department: r.department || null,
      password: r.password || undefined,
    });
    if (err) rejected.push(`${r.email} (${err})`);
    else created++;
  }
  revalidatePath("/admin/users");
  const detail = rejected.length ? `Gagal: ${rejected.slice(0, 5).join("; ")}` : undefined;
  if (rejected.length && !created) flash("/admin/users", "error", "Gagal mengimpor user", detail);
  flash("/admin/users", "ok", `${created} user berhasil diimpor`, detail);
}
