import { Field, SelectField, SubmitButton, TextareaField } from "@/components/ui/Form";
import { toLocalInput } from "@/lib/utils";

export function AssignmentForm({
  action,
  courseId,
  initial,
}: {
  action: (fd: FormData) => Promise<void>;
  courseId: string;
  initial?: { id: string; title: string; description: string | null; type: string; due_at: string | null; max_score: number };
}) {
  return (
    <form action={action} className="grid gap-4 md:grid-cols-2">
      <input type="hidden" name="course_id" value={courseId} />
      {initial && <input type="hidden" name="id" value={initial.id} />}
      <Field label="Title" name="title" required defaultValue={initial?.title} className="md:col-span-2" />
      <TextareaField label="Instructions" name="description" defaultValue={initial?.description ?? ""} className="md:col-span-2" />
      <SelectField label="Type" name="type" defaultValue={initial?.type ?? "individual"} options={[{ value: "individual", label: "Individual" }, { value: "group", label: "Group" }]} />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Due date (WIB)" name="due_at" type="datetime-local" defaultValue={toLocalInput(initial?.due_at)} />
        <Field label="Max score" name="max_score" type="number" min={1} defaultValue={initial?.max_score ?? 100} />
      </div>
      <div className="flex justify-end md:col-span-2">
        <SubmitButton>{initial ? "Save Assignment" : "Create Assignment"}</SubmitButton>
      </div>
    </form>
  );
}
