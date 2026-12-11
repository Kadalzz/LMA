"use client";

import Link from "next/link";
import { buttonClass } from "@/components/ui/Button";
import { ActionForm, ActionFormAlert, CheckboxField, Field, RetryLabel, SelectField, SubmitButton, TextareaField, UploadField, type FormAction } from "@/components/ui/Form";
import { Modal, ModalBody, ModalFooter } from "@/components/ui/Modal";
import { LEVEL_LABEL, TYPE_LABEL, type CourseLevel, type CourseType } from "@/lib/types";

export interface CourseModalValues {
  id?: string;
  title?: string;
  description?: string | null;
  category_id?: string | null;
  instructor_id?: string | null;
  level?: string;
  type?: string;
  thumbnail_name?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  requires_approval?: boolean;
}

export function CourseModal({
  action,
  initial,
  categories,
  staff,
  closeHref,
}: {
  action: FormAction;
  initial: CourseModalValues;
  categories: { id: string; name: string }[];
  staff: { id: string; full_name: string }[];
  closeHref: string;
}) {
  const editing = Boolean(initial.id);
  return (
    <Modal
      title={editing ? "Edit Course" : "Create Course"}
      subtitle={editing ? initial.title : "Buat course baru untuk katalog LMS"}
      icon={editing ? "edit" : "book-open"}
      closeHref={closeHref}
    >
      <ActionForm action={action}>
        <ModalBody>
          {initial.id && <input type="hidden" name="id" value={initial.id} />}
          <ActionFormAlert />
          <Field label="Judul Course" name="title" required defaultValue={initial.title} placeholder="Contoh: Civil 3D for Highway Design" />
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label="Kategori"
              name="category_id"
              required
              defaultValue={initial.category_id ?? ""}
              placeholder="Pilih kategori"
              options={categories.map((c) => ({ value: c.id, label: c.name }))}
            />
            <SelectField
              label="Instructor"
              name="instructor_id"
              required
              defaultValue={initial.instructor_id ?? ""}
              placeholder="Pilih instructor"
              options={staff.map((s) => ({ value: s.id, label: s.full_name }))}
            />
            <SelectField
              label="Tipe Course"
              name="type"
              defaultValue={initial.type ?? "self_paced"}
              options={(Object.keys(TYPE_LABEL) as CourseType[]).map((t) => ({ value: t, label: TYPE_LABEL[t] }))}
            />
            <SelectField
              label="Level"
              name="level"
              defaultValue={initial.level ?? "beginner"}
              options={(Object.keys(LEVEL_LABEL) as CourseLevel[]).map((l) => ({ value: l, label: LEVEL_LABEL[l] }))}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Tanggal Mulai" name="start_date" type="date" defaultValue={initial.start_date ?? ""} />
            <Field label="Tanggal Selesai" name="end_date" type="date" defaultValue={initial.end_date ?? ""} />
          </div>
          <CheckboxField label="Butuh persetujuan" description="Peserta harus mengajukan permintaan sebelum bisa mengikuti course." name="requires_approval" defaultChecked={initial.requires_approval} />
          <TextareaField label="Deskripsi" name="description" rows={3} defaultValue={initial.description ?? ""} />
          <UploadField
            label="Thumbnail"
            name="thumbnail"
            accept="image/png,image/jpeg"
            formats="JPG/PNG, rasio 16:9, maks. 2 MB"
            current={initial.thumbnail_name ? { name: initial.thumbnail_name } : null}
          />
        </ModalBody>
        <ModalFooter>
          <Link href={closeHref} scroll={false} className={buttonClass({ variant: "outline", className: "h-10" })}>
            Batal
          </Link>
          <SubmitButton className="h-10" pendingText="Menyimpan...">
            <RetryLabel label={editing ? "Simpan Perubahan" : "Simpan Course"} />
          </SubmitButton>
        </ModalFooter>
      </ActionForm>
    </Modal>
  );
}
