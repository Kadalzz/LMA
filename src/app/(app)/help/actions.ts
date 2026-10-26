"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole, requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function createTicket(formData: FormData) {
  const { user } = await requireUser();
  const subject = String(formData.get("subject") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const category = String(formData.get("category") ?? "") || null;
  if (subject.length < 5 || body.length < 10) {
    redirect(`/help/tickets/new?error=${encodeURIComponent("Please fill in a clear subject and description.")}`);
  }
  const supabase = await createClient();
  const { error } = await supabase.from("support_tickets").insert({ user_id: user.id, subject, body, category });
  if (error) redirect(`/help/tickets/new?error=${encodeURIComponent("Failed to submit the ticket.")}`);
  revalidatePath("/help/tickets");
  redirect(`/help/tickets?ok=${encodeURIComponent("Ticket submitted. Our team will respond within 24 hours.")}`);
}

export async function updateTicketStatus(formData: FormData) {
  await requireRole(["admin", "instructor"]);
  const id = String(formData.get("id"));
  const status = String(formData.get("status"));
  const supabase = await createClient();
  await supabase.from("support_tickets").update({ status }).eq("id", id);
  revalidatePath("/help/tickets");
}
