"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { hasFile, uploadFile } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";

export async function saveSubmission(formData: FormData) {
  const { user } = await requireUser();
  const assignmentId = String(formData.get("assignment_id"));
  const intent = String(formData.get("intent"));
  const note = String(formData.get("note") ?? "").trim() || null;
  const file = formData.get("file");
  const back = `/assignments/${assignmentId}`;
  const supabase = await createClient();

  const { data: existing } = await supabase
    .from("assignment_submissions")
    .select("id, status, file_url")
    .eq("assignment_id", assignmentId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (existing?.status === "graded") redirect(`${back}?error=${encodeURIComponent("This assignment has already been graded.")}`);

  let fileUrl = existing?.file_url ?? null;
  if (hasFile(file)) {
    try {
      fileUrl = await uploadFile("submissions", `${user.id}/${assignmentId}`, file);
    } catch (e) {
      redirect(`${back}?error=${encodeURIComponent(`Upload failed: ${(e as Error).message}`)}`);
    }
  }
  if (intent === "submit" && !fileUrl && !note) {
    redirect(`${back}?error=${encodeURIComponent("Attach a file or write a note before submitting.")}`);
  }

  const submitted = intent === "submit";
  const { error } = await supabase.from("assignment_submissions").upsert(
    {
      assignment_id: assignmentId,
      user_id: user.id,
      file_url: fileUrl,
      note,
      status: submitted ? "submitted" : "in_progress",
      submitted_at: submitted ? new Date().toISOString() : null,
    },
    { onConflict: "assignment_id,user_id" },
  );
  revalidatePath("/assignments");
  if (error) redirect(`${back}?error=${encodeURIComponent(error.message)}`);
  redirect(`${back}?ok=${encodeURIComponent(submitted ? "Your work has been submitted." : "Draft saved.")}`);
}

export async function deleteSubmission(formData: FormData) {
  const { user } = await requireUser();
  const assignmentId = String(formData.get("assignment_id"));
  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("assignment_submissions")
    .select("id, status, file_url")
    .eq("assignment_id", assignmentId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (existing && existing.status !== "graded") {
    if (existing.file_url) await supabase.storage.from("submissions").remove([existing.file_url]);
    await supabase.from("assignment_submissions").delete().eq("id", existing.id);
  }
  revalidatePath("/assignments");
  redirect(`/assignments/${assignmentId}?ok=${encodeURIComponent("Submission deleted.")}`);
}
