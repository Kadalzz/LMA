"use client";

import Link from "next/link";
import { buttonClass } from "@/components/ui/Button";
import { ActionForm, ActionFormAlert, ConfirmSubmit, Field, SelectField, SubmitButton, TextareaField, RetryLabel, type FormAction } from "@/components/ui/Form";
import { Modal, ModalBody, ModalFooter } from "@/components/ui/Modal";

export interface EventValues {
  id: string;
  title: string;
  description: string | null;
  type: string;
  starts_at: string;
  ends_at: string | null;
}

const local = (iso: string | null | undefined, part: "date" | "time") => {
  if (!iso) return "";
  const d = new Date(new Date(iso).getTime() + 7 * 3600 * 1000).toISOString();
  return part === "date" ? d.slice(0, 10) : d.slice(11, 16);
};

export function EventModal({
  action,
  deleteAction,
  initial,
  defaultDate,
  closeHref,
}: {
  action: FormAction;
  deleteAction: (fd: FormData) => Promise<void>;
  initial?: EventValues;
  defaultDate?: string;
  closeHref: string;
}) {
  return (
    <Modal
      title={initial ? "Ubah Event" : "Tambah Event"}
      subtitle={initial ? initial.title : "Tambahkan jadwal ke kalender belajar"}
      icon="calendar"
      closeHref={closeHref}
    >
      <ActionForm action={action}>
        <ModalBody>
          {initial && <input type="hidden" name="id" value={initial.id} />}
          <ActionFormAlert />
          <Field label="Judul Event" name="title" required defaultValue={initial?.title} placeholder="Contoh: Belajar mandiri Civil 3D" />
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label="Tipe Event"
              name="type"
              required
              defaultValue={initial?.type ?? "other"}
              options={[
                { value: "discussion", label: "Discussion / Q&A" },
                { value: "webinar", label: "Webinar / Workshop" },
                { value: "other", label: "Other Event" },
              ]}
            />
            <Field label="Tanggal" name="date" type="date" required defaultValue={initial ? local(initial.starts_at, "date") : defaultDate} />
            <Field label="Jam Mulai" name="start_time" type="time" required defaultValue={local(initial?.starts_at, "time")} />
            <Field label="Jam Selesai" name="end_time" type="time" required defaultValue={local(initial?.ends_at, "time")} />
          </div>
          <TextareaField label="Catatan" name="description" rows={3} defaultValue={initial?.description ?? ""} />
        </ModalBody>
        <ModalFooter>
          {initial && (
            <ConfirmSubmit
              form="delete-event"
              variant="link"
              className="mr-auto"
              title="Hapus event ini?"
              message={`"${initial.title}" pada ${new Date(initial.starts_at).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" })} akan dihapus dari kalendermu.`}
              confirmLabel="Ya, Hapus Event"
            >
              Hapus Event
            </ConfirmSubmit>
          )}
          <Link href={closeHref} scroll={false} className={buttonClass({ variant: "outline", className: "h-10" })}>
            Batal
          </Link>
          <SubmitButton className="h-10" pendingText="Menyimpan...">
            <RetryLabel label={initial ? "Simpan Perubahan" : "Simpan Event"} />
          </SubmitButton>
        </ModalFooter>
      </ActionForm>
      {initial && (
        <form id="delete-event" action={deleteAction} className="hidden">
          <input type="hidden" name="id" value={initial.id} />
          <input type="hidden" name="title" value={initial.title} />
        </form>
      )}
    </Modal>
  );
}
