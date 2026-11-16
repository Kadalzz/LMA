"use client";

import Link from "next/link";
import { buttonClass } from "@/components/ui/Button";
import { ActionForm, ActionFormAlert, Field, RetryLabel, SelectField, SubmitButton, TextareaField, type FormAction } from "@/components/ui/Form";
import { Modal, ModalBody, ModalFooter } from "@/components/ui/Modal";

export function TicketModal({ action, categories, closeHref }: { action: FormAction; categories: string[]; closeHref: string }) {
  return (
    <Modal title="Kirim Tiket Bantuan" subtitle="Tim support membalas dalam 1×24 jam kerja" icon="message" closeHref={closeHref}>
      <ActionForm action={action}>
        <ModalBody>
          <ActionFormAlert />
          <SelectField label="Kategori" name="category" required defaultValue="" placeholder="Pilih kategori" options={categories.map((c) => ({ value: c, label: c }))} />
          <Field label="Subjek" name="subject" required placeholder="Contoh: Tidak bisa join live session Civil 3D" />
          <TextareaField label="Deskripsi masalah" name="body" required rows={4} placeholder="Apa yang terjadi? Sertakan nama course atau halaman." />
        </ModalBody>
        <ModalFooter>
          <Link href={closeHref} scroll={false} className={buttonClass({ variant: "outline", className: "h-10" })}>
            Batal
          </Link>
          <SubmitButton className="h-10" pendingText="Mengirim...">
            <RetryLabel label="Kirim Tiket" />
          </SubmitButton>
        </ModalFooter>
      </ActionForm>
    </Modal>
  );
}
