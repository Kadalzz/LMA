import { LinkButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Field, SelectField, SubmitButton, TextareaField } from "@/components/ui/Form";
import { DISCUSSION_TYPE, type DiscussionType } from "./shared";

export function DiscussionForm({
  action,
  courses,
  initial,
  cancelHref,
}: {
  action: (formData: FormData) => Promise<void>;
  courses: { id: string; title: string }[];
  initial: { id?: string; title?: string; body?: string; type?: string; course_id?: string | null; tags?: string[] };
  cancelHref: string;
}) {
  return (
    <Card>
      <form action={action} className="flex flex-col gap-4">
        {initial.id && <input type="hidden" name="id" value={initial.id} />}
        <Field label="Title" name="title" required minLength={5} defaultValue={initial.title} placeholder="e.g. How to create an alignment from an existing surface?" />
        <div className="grid gap-4 md:grid-cols-2">
          <SelectField
            label="Category"
            name="type"
            defaultValue={initial.type ?? "discussion"}
            options={(Object.keys(DISCUSSION_TYPE) as DiscussionType[]).map((t) => ({ value: t, label: DISCUSSION_TYPE[t].label }))}
          />
          <SelectField
            label="Related course"
            name="course_id"
            defaultValue={initial.course_id ?? ""}
            placeholder="General (no course)"
            options={courses.map((c) => ({ value: c.id, label: c.title }))}
          />
        </div>
        <Field label="Tags" name="tags" defaultValue={initial.tags?.join(", ")} hint="Separate with commas, e.g. Civil 3D, Alignment" />
        <TextareaField label="Description" name="body" required minLength={10} rows={8} defaultValue={initial.body} placeholder="Describe your question or idea in detail..." />
        <div className="flex justify-end gap-2">
          <LinkButton href={cancelHref} variant="outline">
            Cancel
          </LinkButton>
          <SubmitButton>{initial.id ? "Save Changes" : "Post Discussion"}</SubmitButton>
        </div>
      </form>
    </Card>
  );
}
