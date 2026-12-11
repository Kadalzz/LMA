import { CheckboxField, Field, SelectField, SubmitButton, TextareaField } from "@/components/ui/Form";
import { QUIZ_KIND_LABEL, type QuizKind } from "@/lib/types";
import { toLocalInput } from "@/lib/utils";

export function QuizForm({
  action,
  courseId,
  initial,
}: {
  action: (fd: FormData) => Promise<void>;
  courseId: string;
  initial?: { id: string; title: string; kind: string; description: string | null; time_limit_minutes: number; passing_score: number; due_at: string | null; is_published: boolean };
}) {
  return (
    <form action={action} className="grid gap-4 md:grid-cols-2">
      <input type="hidden" name="course_id" value={courseId} />
      {initial && <input type="hidden" name="id" value={initial.id} />}
      <Field label="Quiz title" name="title" required defaultValue={initial?.title} className="md:col-span-2" />
      <SelectField
        label="Jenis"
        name="kind"
        defaultValue={initial?.kind ?? "quiz"}
        options={(Object.keys(QUIZ_KIND_LABEL) as QuizKind[]).map((k) => ({ value: k, label: QUIZ_KIND_LABEL[k] }))}
        hint="Pre-test dikerjakan sebelum materi. Post-test wajib lulus untuk menyelesaikan course."
        className="md:col-span-2"
      />
      <TextareaField label="Description" name="description" rows={2} defaultValue={initial?.description ?? ""} className="md:col-span-2" />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Time limit (min)" name="time_limit_minutes" type="number" min={1} defaultValue={initial?.time_limit_minutes ?? 30} />
        <Field label="Passing score (%)" name="passing_score" type="number" min={0} max={100} defaultValue={initial?.passing_score ?? 70} />
      </div>
      <Field label="Due date (WIB)" name="due_at" type="datetime-local" defaultValue={toLocalInput(initial?.due_at)} />
      <CheckboxField label="Published" description="Learners can see and take this quiz." name="is_published" defaultChecked={initial?.is_published ?? true} />
      <div className="flex justify-end md:col-span-2">
        <SubmitButton>{initial ? "Save Quiz" : "Create Quiz"}</SubmitButton>
      </div>
    </form>
  );
}

export function QuestionFields({ initial }: { initial?: { question: string; options: string[]; points: number; correct: number } }) {
  const opts = [...(initial?.options ?? []), "", "", "", ""].slice(0, Math.max(4, initial?.options.length ?? 0));
  return (
    <div className="flex flex-col gap-3">
      <TextareaField label="Question" name="question" rows={2} required defaultValue={initial?.question} />
      <div className="grid gap-2 md:grid-cols-2">
        {opts.map((o, i) => (
          <label key={i} className="flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2">
            <input type="radio" name="correct" value={i} defaultChecked={initial ? initial.correct === i : i === 0} className="accent-success" aria-label={`Option ${String.fromCharCode(65 + i)} is correct`} />
            <span className="text-xs font-bold text-muted">{String.fromCharCode(65 + i)}</span>
            <input name="options" defaultValue={o} placeholder={`Option ${String.fromCharCode(65 + i)}`} className="min-w-0 flex-1 bg-transparent text-[13px] outline-none" />
          </label>
        ))}
      </div>
      <p className="text-xs text-muted">Select the radio button next to the correct answer. Empty options are ignored.</p>
      <Field label="Points" name="points" type="number" min={1} defaultValue={initial?.points ?? 1} className="w-32" />
    </div>
  );
}
