"use client";

import Link from "next/link";
import { buttonClass } from "@/components/ui/Button";
import { ActionForm, ActionFormAlert, SubmitButton, TextareaField, UploadField, RetryLabel, type FormAction } from "@/components/ui/Form";
import { Modal, ModalBody, ModalFooter } from "@/components/ui/Modal";

export interface SubmissionFormProps {
  action: FormAction;
  assignmentId: string;
  back: string;
  current?: { name: string; meta?: string } | null;
  note?: string | null;
  editing?: boolean;
}

function Fields({ assignmentId, back, current, note }: SubmissionFormProps) {
  return (
    <>
      <input type="hidden" name="assignment_id" value={assignmentId} />
      <input type="hidden" name="back" value={back} />
      <ActionFormAlert />
      <UploadField label="File Tugas" name="file" required current={current} />
      <TextareaField label="Catatan untuk Instructor" name="note" defaultValue={note ?? ""} placeholder="Tambahkan catatan (opsional)" />
    </>
  );
}

export function SubmissionModal(props: SubmissionFormProps & { subtitle: string; closeHref: string }) {
  return (
    <Modal title={props.editing ? "Ubah Submission" : "Kumpulkan Tugas"} subtitle={props.subtitle} icon={props.editing ? "edit" : "upload"} closeHref={props.closeHref}>
      <ActionForm action={props.action}>
        <ModalBody>
          <Fields {...props} />
        </ModalBody>
        <ModalFooter>
          <Link href={props.closeHref} scroll={false} className={buttonClass({ variant: "outline", className: "h-10" })}>
            Batal
          </Link>
          <SubmitButton className="h-10" pendingText="Mengirim...">
            <RetryLabel label={props.editing ? "Simpan Perubahan" : "Kirim Tugas"} />
          </SubmitButton>
        </ModalFooter>
      </ActionForm>
    </Modal>
  );
}

export function SubmissionPanel(props: SubmissionFormProps) {
  return (
    <ActionForm action={props.action} className="flex flex-col gap-4">
      <Fields {...props} />
      <SubmitButton className="h-10 w-full" pendingText="Mengirim...">
        Kirim Tugas
      </SubmitButton>
      <SubmitButton variant="outline" className="h-9 w-full" pendingText="Menyimpan..." intent="draft">
        Simpan sebagai draft
      </SubmitButton>
    </ActionForm>
  );
}
