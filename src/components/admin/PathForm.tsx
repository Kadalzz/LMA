import { CheckboxField, Field, SelectField, SubmitButton, TextareaField } from "@/components/ui/Form";

export function PathForm({
  action,
  initial,
  categories,
}: {
  action: (fd: FormData) => Promise<void>;
  initial?: { id: string; title: string; slug: string; description: string | null; category_id: string | null; is_published: boolean };
  categories: { id: string; name: string }[];
}) {
  return (
    <form action={action} className="grid gap-4 md:grid-cols-2">
      {initial && <input type="hidden" name="id" value={initial.id} />}
      <Field label="Title" name="title" required defaultValue={initial?.title} />
      <Field label="URL slug" name="slug" defaultValue={initial?.slug} hint="Leave empty to generate from the title." />
      <TextareaField label="Description" name="description" rows={3} defaultValue={initial?.description ?? ""} className="md:col-span-2" />
      <SelectField label="Category" name="category_id" defaultValue={initial?.category_id ?? ""} placeholder="None" options={categories.map((c) => ({ value: c.id, label: c.name }))} />
      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] font-medium text-ink">Thumbnail</span>
        <input type="file" name="thumbnail" accept="image/*" className="h-10 rounded-lg border border-line px-2 py-1.5 text-[13px] file:mr-3 file:rounded file:border-0 file:bg-primary-light file:px-3 file:py-1 file:text-primary" />
      </label>
      <CheckboxField label="Published" description="Visible to learners." name="is_published" defaultChecked={initial?.is_published ?? true} />
      <div className="flex justify-end md:col-span-2">
        <SubmitButton>{initial ? "Save Path" : "Create Path"}</SubmitButton>
      </div>
    </form>
  );
}
