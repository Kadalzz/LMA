"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { flash } from "@/lib/flash";
import { createClient } from "@/lib/supabase/server";

export async function startQuiz(formData: FormData) {
  const { user } = await requireUser();
  const quizId = String(formData.get("quiz_id"));
  const supabase = await createClient();
  const { data: open } = await supabase
    .from("quiz_attempts")
    .select("id")
    .eq("quiz_id", quizId)
    .eq("user_id", user.id)
    .is("submitted_at", null)
    .maybeSingle();
  let attemptId = open?.id as string | undefined;
  if (!attemptId) {
    const { data, error } = await supabase.from("quiz_attempts").insert({ quiz_id: quizId, user_id: user.id }).select("id").single();
    if (error?.code === "42501") flash(`/quizzes/${quizId}`, "error", "Quiz belum terbuka", "Syarat untuk mengerjakan quiz ini belum terpenuhi.");
    if (error || !data) flash(`/quizzes/${quizId}`, "error", "Gagal memulai quiz", "Coba lagi beberapa saat lagi.");
    attemptId = data.id;
  }
  redirect(`/quizzes/${quizId}/take/${attemptId}`);
}

export async function saveAnswers(attemptId: string, answers: Record<string, number>) {
  const { user } = await requireUser();
  const supabase = await createClient();
  await supabase
    .from("quiz_attempts")
    .update({ answers })
    .eq("id", attemptId)
    .eq("user_id", user.id)
    .is("submitted_at", null);
}

export async function submitQuiz(quizId: string, attemptId: string, answers: Record<string, number>) {
  await requireUser();
  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_quiz", { p_attempt: attemptId, p_answers: answers });
  if (error) flash(`/quizzes/${quizId}`, "error", "Gagal mengumpulkan quiz", "Jawaban kamu tersimpan. Coba kumpulkan lagi.");
  revalidatePath("/quizzes");
  redirect(`/quizzes/${quizId}/result/${attemptId}`);
}
