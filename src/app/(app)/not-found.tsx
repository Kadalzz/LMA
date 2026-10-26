import { SearchX } from "lucide-react";
import { LinkButton } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <div className="flex max-w-md flex-col items-center gap-4 rounded-2xl border border-line bg-white p-8 text-center">
        <span className="grid size-16 place-items-center rounded-full bg-primary-light text-primary">
          <SearchX className="size-8" />
        </span>
        <h1 className="text-xl font-bold text-navy-dark">Halaman tidak ditemukan</h1>
        <p className="text-sm text-muted">Data yang kamu cari mungkin sudah dihapus atau kamu tidak punya akses.</p>
        <LinkButton href="/dashboard">Kembali ke Dashboard</LinkButton>
      </div>
    </div>
  );
}
