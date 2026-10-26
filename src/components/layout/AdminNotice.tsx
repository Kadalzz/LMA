import { KeyRound } from "lucide-react";

export function ServiceKeyNotice() {
  return (
    <div className="flex items-start gap-3 rounded-lg bg-warning-light px-4 py-3 text-[13px] text-warning">
      <KeyRound className="mt-0.5 size-4 shrink-0" />
      <p>
        <b>SUPABASE_SERVICE_ROLE_KEY</b> belum diisi di <code>.env.local</code>. Menambah, mengimpor, dan menghapus user membutuhkan key ini
        (Supabase Dashboard → Project Settings → API → service_role). Mengubah role dan status user tetap bisa dilakukan.
      </p>
    </div>
  );
}
