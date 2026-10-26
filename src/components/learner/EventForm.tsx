import { LinkButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Field, SelectField, SubmitButton, TextareaField } from "@/components/ui/Form";
import { toLocalInput } from "@/lib/utils";

export function EventForm({
  action,
  initial,
}: {
  action: (formData: FormData) => Promise<void>;
  initial?: { id: string; title: string; description: string | null; type: string; starts_at: string; ends_at: string | null };
}) {
  return (
    <Card>
      <form action={action} className="flex flex-col gap-4">
        {initial && <input type="hidden" name="id" value={initial.id} />}
        <Field label="Title" name="title" required defaultValue={initial?.title} placeholder="e.g. Study group: Corridor modeling" />
        <SelectField
          label="Event type"
          name="type"
          defaultValue={initial?.type ?? "other"}
          options={[
            { value: "other", label: "Other Event" },
            { value: "discussion", label: "Discussion / Q&A" },
            { value: "webinar", label: "Webinar / Workshop" },
          ]}
        />
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Starts (WIB)" name="starts_at" type="datetime-local" required defaultValue={toLocalInput(initial?.starts_at)} />
          <Field label="Ends (WIB)" name="ends_at" type="datetime-local" defaultValue={toLocalInput(initial?.ends_at)} />
        </div>
        <TextareaField label="Notes" name="description" defaultValue={initial?.description ?? ""} />
        <div className="flex justify-end gap-2">
          <LinkButton href="/calendar" variant="outline">
            Cancel
          </LinkButton>
          <SubmitButton>{initial ? "Save Changes" : "Add Event"}</SubmitButton>
        </div>
      </form>
    </Card>
  );
}
