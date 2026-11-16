"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/ui/Form";
import { requireRole, requireUser } from "@/lib/auth";
import { flash } from "@/lib/flash";
import { createClient } from "@/lib/supabase/server";

export async function createTicket(_prev: FormState, formData: FormData): Promise<FormState> {
  const { user } = await requireUser();
  const subject = String(formData.get("subject") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const category = String(formData.get("category") ?? "");
  const fields: Record<string, string> = {};
  if (!category) fields.category = "Pilih kategori masalah.";
  if (subject.length < 5) fields.subject = "Subjek minimal 5 karakter.";
  if (body.length < 10) fields.body = "Jelaskan masalahmu minimal 10 karakter.";
  if (Object.keys(fields).length) return { fields, nonce: Date.now() };

  const supabase = await createClient();
  const { data, error } = await supabase.from("support_tickets").insert({ user_id: user.id, subject, body, category }).select("id").single();
  if (error || !data) {
    return {
      error: "Tiket belum terkirim karena koneksi terputus. Isian kamu tetap aman.",
      toast: { title: "Gagal mengirim tiket", message: "Tiket belum terkirim. Periksa koneksi atau hubungi support lewat email." },
      nonce: Date.now(),
    };
  }
  revalidatePath("/help/tickets");
  flash("/help", "ok", "Tiket berhasil dikirim", `Nomor tiket #${data.id.slice(0, 8).toUpperCase()}. Tim support akan membalas dalam 24 jam.`);
}

export async function updateTicketStatus(formData: FormData) {
  await requireRole(["admin", "instructor"]);
  const id = String(formData.get("id"));
  const status = String(formData.get("status"));
  const supabase = await createClient();
  await supabase.from("support_tickets").update({ status }).eq("id", id);
  revalidatePath("/help/tickets");
}
