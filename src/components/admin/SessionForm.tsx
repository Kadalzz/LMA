import { Field, SelectField, SubmitButton, TextareaField } from "@/components/ui/Form";
import { LEVEL_LABEL, type CourseLevel } from "@/lib/types";
import { toLocalInput } from "@/lib/utils";

export interface SessionValues {
  id: string;
  title: string;
  description: string | null;
  course_id: string | null;
  category_id: string | null;
  instructor_id: string | null;
  level: string;
  starts_at: string;
  ends_at: string;
  meeting_url: string | null;
  recording_url: string | null;
  capacity: number | null;
}

export function SessionForm({
  action,
  initial,
  courses,
  categories,
  staff,
}: {
  action: (fd: FormData) => Promise<void>;
  initial?: SessionValues;
  courses: { id: string; title: string }[];
  categories: { id: string; name: string }[];
  staff: { id: string; full_name: string }[];
}) {
  return (
    <form action={action} className="grid gap-4 md:grid-cols-2">
      {initial && <input type="hidden" name="id" value={initial.id} />}
      <Field label="Session title" name="title" required defaultValue={initial?.title} className="md:col-span-2" />
      <TextareaField label="Description" name="description" rows={3} defaultValue={initial?.description ?? ""} className="md:col-span-2" />
      <Field label="Starts (WIB)" name="starts_at" type="datetime-local" required defaultValue={toLocalInput(initial?.starts_at)} />
      <Field label="Ends (WIB)" name="ends_at" type="datetime-local" required defaultValue={toLocalInput(initial?.ends_at)} />
      <SelectField label="Related course" name="course_id" defaultValue={initial?.course_id ?? ""} placeholder="None" options={courses.map((c) => ({ value: c.id, label: c.title }))} />
      <SelectField label="Category" name="category_id" defaultValue={initial?.category_id ?? ""} placeholder="None" options={categories.map((c) => ({ value: c.id, label: c.name }))} />
      <SelectField label="Instructor" name="instructor_id" defaultValue={initial?.instructor_id ?? ""} placeholder="Me" options={staff.map((s) => ({ value: s.id, label: s.full_name }))} />
      <SelectField label="Level" name="level" defaultValue={initial?.level ?? "all_level"} options={(Object.keys(LEVEL_LABEL) as CourseLevel[]).map((l) => ({ value: l, label: LEVEL_LABEL[l] }))} />
      <Field label="Meeting link" name="meeting_url" type="url" defaultValue={initial?.meeting_url ?? ""} placeholder="https://zoom.us/j/... or Google Meet / Teams" />
      <Field label="Recording link" name="recording_url" type="url" defaultValue={initial?.recording_url ?? ""} placeholder="Add after the session" />
      <Field label="Capacity" name="capacity" type="number" min={0} defaultValue={initial?.capacity ?? ""} placeholder="Unlimited" />
      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] font-medium text-ink">Thumbnail</span>
        <input type="file" name="thumbnail" accept="image/*" className="h-10 rounded-lg border border-line px-2 py-1.5 text-[13px] file:mr-3 file:rounded file:border-0 file:bg-primary-light file:px-3 file:py-1 file:text-primary" />
      </label>
      <div className="flex justify-end md:col-span-2">
        <SubmitButton>{initial ? "Save Session" : "Create Session"}</SubmitButton>
      </div>
    </form>
  );
}
