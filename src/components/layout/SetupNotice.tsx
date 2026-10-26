import { TriangleAlert } from "lucide-react";

export function SetupNotice() {
  return (
    <div className="mb-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
      <p className="mb-1 flex items-center gap-2 font-bold">
        <TriangleAlert className="size-4" /> Supabase belum dikonfigurasi
      </p>
      <p>
        Salin <code className="font-mono">.env.example</code> menjadi <code className="font-mono">.env.local</code>,
        isi <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> dan{" "}
        <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, lalu restart <code>npm run dev</code>.
      </p>
    </div>
  );
}
