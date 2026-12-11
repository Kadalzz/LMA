"use client";

import { ActionForm, ActionFormAlert, SelectField, SubmitButton, TextareaField, type FormAction } from "@/components/ui/Form";

const SCORES = [
  { value: "5", label: "5 - Sangat baik" },
  { value: "4", label: "4 - Baik" },
  { value: "3", label: "3 - Cukup" },
  { value: "2", label: "2 - Kurang" },
  { value: "1", label: "1 - Sangat kurang" },
];

export function ReviewForm({
  action,
  courseId,
  slug,
  initial,
}: {
  action: FormAction;
  courseId: string;
  slug: string;
  initial: { rating: number; comment: string | null } | null;
}) {
  return (
    <ActionForm action={action} className="flex flex-col gap-3 rounded-xl border border-line p-4">
      <input type="hidden" name="course_id" value={courseId} />
      <input type="hidden" name="slug" value={slug} />
      <ActionFormAlert />
      <SelectField label="Rating" name="rating" required placeholder="Pilih rating" defaultValue={initial ? String(initial.rating) : ""} options={SCORES} />
      <TextareaField label="Ulasan" name="comment" rows={3} maxLength={1000} defaultValue={initial?.comment ?? ""} placeholder="Ceritakan pengalamanmu di course ini" />
      <SubmitButton className="self-start" pendingText="Menyimpan...">
        {initial ? "Perbarui Ulasan" : "Kirim Ulasan"}
      </SubmitButton>
    </ActionForm>
  );
}

export function FeedbackForm({
  action,
  courseId,
  slug,
  initial,
}: {
  action: FormAction;
  courseId: string;
  slug: string;
  initial: { material_score: number; instructor_score: number; suggestion: string | null } | null;
}) {
  return (
    <ActionForm action={action} className="flex flex-col gap-3">
      <input type="hidden" name="course_id" value={courseId} />
      <input type="hidden" name="slug" value={slug} />
      <ActionFormAlert />
      <SelectField label="Materi" name="material_score" required placeholder="Pilih nilai" defaultValue={initial ? String(initial.material_score) : ""} options={SCORES} />
      <SelectField label="Instruktur" name="instructor_score" required placeholder="Pilih nilai" defaultValue={initial ? String(initial.instructor_score) : ""} options={SCORES} />
      <TextareaField label="Saran" name="suggestion" rows={3} maxLength={1000} defaultValue={initial?.suggestion ?? ""} />
      <SubmitButton pendingText="Mengirim...">{initial ? "Perbarui Feedback" : "Kirim Feedback"}</SubmitButton>
    </ActionForm>
  );
}
