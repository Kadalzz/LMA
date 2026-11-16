"use client";

import Link from "next/link";
import { buttonClass } from "@/components/ui/Button";
import { ActionForm, ActionFormAlert, Field, SelectField, SubmitButton, TextareaField, RetryLabel, type FormAction } from "@/components/ui/Form";
import { Modal, ModalBody, ModalFooter } from "@/components/ui/Modal";
import { DISCUSSION_TYPE, type DiscussionType } from "./shared";

export interface DiscussionValues {
  id?: string;
  title?: string;
  body?: string;
  type?: string;
  course_id?: string | null;
  tags?: string[];
}

export function DiscussionModal({
  action,
  courses,
  initial,
  closeHref,
}: {
  action: FormAction;
  courses: { id: string; title: string }[];
  initial: DiscussionValues;
  closeHref: string;
}) {
  const editing = Boolean(initial.id);
  return (
    <Modal
      title={editing ? "Ubah Diskusi" : "Mulai Diskusi"}
      subtitle={editing ? initial.title : "Tanyakan atau bagikan sesuatu ke peserta lain"}
      icon={editing ? "edit" : "message"}
      closeHref={closeHref}
    >
      <ActionForm action={action}>
        <ModalBody>
          {initial.id && <input type="hidden" name="id" value={initial.id} />}
          <ActionFormAlert />
          <Field label="Judul" name="title" required defaultValue={initial.title} placeholder="Tulis judul yang jelas dan spesifik" />
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label="Tipe"
              name="type"
              required
              defaultValue={initial.type ?? "discussion"}
              options={(Object.keys(DISCUSSION_TYPE) as DiscussionType[]).map((t) => ({ value: t, label: DISCUSSION_TYPE[t].label }))}
            />
            <SelectField
              label="Course terkait"
              name="course_id"
              defaultValue={initial.course_id ?? ""}
              placeholder="Umum (tanpa course)"
              options={courses.map((c) => ({ value: c.id, label: c.title }))}
            />
          </div>
          <TextareaField label="Isi" name="body" required rows={4} defaultValue={initial.body} placeholder="Jelaskan pertanyaan atau idemu secara detail..." />
          <Field label="Tag" name="tags" defaultValue={initial.tags?.join(", ")} placeholder="Civil 3D, Alignment" hint="Maksimal 3 tag" />
        </ModalBody>
        <ModalFooter>
          <Link href={closeHref} scroll={false} className={buttonClass({ variant: "outline", className: "h-10" })}>
            Batal
          </Link>
          <SubmitButton className="h-10" pendingText="Menyimpan...">
            <RetryLabel label={editing ? "Simpan Perubahan" : "Kirim"} />
          </SubmitButton>
        </ModalFooter>
      </ActionForm>
    </Modal>
  );
}
