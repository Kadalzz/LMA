"use client";

import Link from "next/link";
import { buttonClass } from "@/components/ui/Button";
import { ActionForm, ActionFormAlert, Field, SelectField, SubmitButton, TextareaField, UploadField, RetryLabel, type FormAction } from "@/components/ui/Form";
import { Modal, ModalBody, ModalFooter } from "@/components/ui/Modal";

export interface ResourceValues {
  id: string;
  title: string;
  description: string | null;
  category: string;
  course_id: string | null;
  tags: string[];
  file_name: string;
  file_meta?: string;
}

export function ResourceModal({
  action,
  categories,
  courses,
  initial,
  closeHref,
}: {
  action: FormAction;
  categories: readonly string[];
  courses: { id: string; title: string }[];
  initial?: ResourceValues;
  closeHref: string;
}) {
  return (
    <Modal
      title={initial ? "Ubah Resource" : "Unggah Resource"}
      subtitle={initial ? initial.title : "Bagikan materi, template, atau panduan"}
      icon={initial ? "edit" : "upload"}
      closeHref={closeHref}
    >
      <ActionForm action={action}>
        <ModalBody>
          {initial && <input type="hidden" name="id" value={initial.id} />}
          <ActionFormAlert />
          <UploadField label="File" name="file" required current={initial ? { name: initial.file_name, meta: initial.file_meta } : null} />
          <Field label="Judul Resource" name="title" required defaultValue={initial?.title} placeholder="Contoh: Template Typical Section Jalan" />
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label="Kategori"
              name="category"
              required
              defaultValue={initial?.category ?? ""}
              placeholder="Pilih kategori"
              options={categories.map((c) => ({ value: c, label: c }))}
            />
            <SelectField
              label="Course terkait"
              name="course_id"
              defaultValue={initial?.course_id ?? ""}
              placeholder="Umum (tanpa course)"
              options={courses.map((c) => ({ value: c.id, label: c.title }))}
            />
          </div>
          <TextareaField label="Deskripsi" name="description" rows={3} defaultValue={initial?.description ?? ""} />
          <Field label="Tag" name="tags" defaultValue={initial?.tags.join(", ")} placeholder="Bina Marga, Standards" />
        </ModalBody>
        <ModalFooter>
          <Link href={closeHref} scroll={false} className={buttonClass({ variant: "outline", className: "h-10" })}>
            Batal
          </Link>
          <SubmitButton className="h-10" pendingText="Mengunggah...">
            <RetryLabel label={initial ? "Simpan Perubahan" : "Unggah"} />
          </SubmitButton>
        </ModalFooter>
      </ActionForm>
    </Modal>
  );
}
