import { LinkButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { CheckboxField, Field, SelectField, SubmitButton, TextareaField } from "@/components/ui/Form";
import { LEVEL_LABEL, STATUS_LABEL, TYPE_LABEL, type Category, type CourseLevel, type CourseStatus, type CourseType } from "@/lib/types";

export interface CourseFormValues {
  id?: string;
  title?: string;
  slug?: string;
  description?: string | null;
  thumbnail_url?: string | null;
  category_id?: string | null;
  instructor_id?: string | null;
  level?: string;
  type?: string;
  status?: string;
  language?: string;
  is_featured?: boolean;
  start_date?: string | null;
  end_date?: string | null;
  requires_approval?: boolean;
}

export function CourseForm({
  action,
  initial,
  categories,
  staff,
}: {
  action: (fd: FormData) => Promise<void>;
  initial: CourseFormValues;
  categories: Category[];
  staff: { id: string; full_name: string }[];
}) {
  return (
    <Card>
      <form action={action} className="grid gap-4 md:grid-cols-2">
        {initial.id && <input type="hidden" name="id" value={initial.id} />}
        <Field label="Course title" name="title" required defaultValue={initial.title} className="md:col-span-2" />
        <Field label="URL slug" name="slug" defaultValue={initial.slug} hint="Leave empty to generate from the title." />
        <SelectField label="Language" name="language" defaultValue={initial.language ?? "id"} options={[{ value: "id", label: "Bahasa Indonesia" }, { value: "en", label: "English" }]} />
        <TextareaField label="Description" name="description" defaultValue={initial.description ?? ""} className="md:col-span-2" />
        <SelectField label="Category" name="category_id" defaultValue={initial.category_id ?? ""} placeholder="No category" options={categories.map((c) => ({ value: c.id, label: c.name }))} />
        <SelectField label="Instructor" name="instructor_id" defaultValue={initial.instructor_id ?? ""} placeholder="Not assigned" options={staff.map((s) => ({ value: s.id, label: s.full_name }))} />
        <SelectField label="Level" name="level" defaultValue={initial.level ?? "beginner"} options={(Object.keys(LEVEL_LABEL) as CourseLevel[]).map((l) => ({ value: l, label: LEVEL_LABEL[l] }))} />
        <SelectField label="Type" name="type" defaultValue={initial.type ?? "self_paced"} options={(Object.keys(TYPE_LABEL) as CourseType[]).map((t) => ({ value: t, label: TYPE_LABEL[t] }))} />
        <SelectField label="Status" name="status" defaultValue={initial.status ?? "draft"} options={(Object.keys(STATUS_LABEL) as CourseStatus[]).map((s) => ({ value: s, label: STATUS_LABEL[s] }))} />
        <Field label="Start date" name="start_date" type="date" defaultValue={initial.start_date ?? ""} />
        <Field label="End date" name="end_date" type="date" defaultValue={initial.end_date ?? ""} />
        <label className="flex flex-col gap-1.5">
          <span className="text-[13px] font-medium text-ink">Thumbnail image</span>
          <input type="file" name="thumbnail" accept="image/*" className="h-10 rounded-lg border border-line px-2 py-1.5 text-[13px] file:mr-3 file:rounded file:border-0 file:bg-primary-light file:px-3 file:py-1 file:text-primary" />
          {initial.thumbnail_url && <span className="text-xs text-muted">Current thumbnail will be kept if no new file is chosen.</span>}
        </label>
        <div className="md:col-span-2">
          <CheckboxField label="Featured course" description="Highlighted in the course catalog." name="is_featured" defaultChecked={initial.is_featured} />
        </div>
        <div className="md:col-span-2">
          <CheckboxField label="Butuh persetujuan" description="Peserta harus mengajukan permintaan sebelum bisa mengikuti course." name="requires_approval" defaultChecked={initial.requires_approval} />
        </div>
        <div className="flex justify-end gap-2 md:col-span-2">
          <LinkButton href="/admin/courses" variant="outline">
            Cancel
          </LinkButton>
          <SubmitButton>{initial.id ? "Save Changes" : "Create Course"}</SubmitButton>
        </div>
      </form>
    </Card>
  );
}
