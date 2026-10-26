import { Icon } from "@/components/ui/Icon";
import { LogoFull, LogoMark } from "@/components/ui/Logo";
import { SetupNotice } from "@/components/layout/SetupNotice";
import { isSupabaseConfigured } from "@/lib/supabase/config";

const FEATURES = [
  "Kursus Civil 3D, BIM, HSE & lainnya",
  "Live session bersama instruktur ahli",
  "Sertifikat resmi PT Lancarjaya Mandiri Abadi",
];

const STRIPES = [
  { left: -110, bottom: 432, rotate: "-rotate-10" },
  { left: -66, bottom: 368, rotate: "-rotate-8" },
  { left: -23, bottom: 303, rotate: "-rotate-6" },
  { left: 19, bottom: 239, rotate: "-rotate-4" },
  { left: 60, bottom: 174, rotate: "-rotate-2" },
  { left: 100, bottom: 110, rotate: "" },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-white">
      <div className="relative hidden flex-1 overflow-hidden bg-[linear-gradient(136deg,#12449c_14.286%,#0a2c6b_85.714%)] text-white lg:block">
        {STRIPES.map((s) => (
          <span
            key={s.left}
            className={`absolute h-2.5 w-[1400px] rounded-[5px] bg-white/8 ${s.rotate}`}
            style={{ left: s.left, bottom: s.bottom }}
          />
        ))}
        <div className="relative flex min-h-full flex-col px-[120px] pb-[46px] pt-[120px]">
          <LogoMark size={102.4} />
          <div className="mt-[78px] flex flex-col gap-4">
            <h1 className="text-[56px] font-bold leading-16 tracking-[-0.56px]">
              LMA Learning
              <br />
              Management System
            </h1>
            <p className="text-xl">Developing People, Building a Better Infrastructure</p>
          </div>
          <ul className="mt-[92px] flex flex-col gap-3.5">
            {FEATURES.map((f) => (
              <li key={f} className="flex items-center gap-3 text-base">
                <span className="grid size-7 place-items-center rounded-full bg-white/15">
                  <Icon src="/figma/icons/feature-check.svg" size={14} />
                </span>
                {f}
              </li>
            ))}
          </ul>
          <p className="mt-auto pt-16 text-xs opacity-70">© 2026 PT Lancarjaya Mandiri Abadi · Bekasi, Indonesia</p>
        </div>
      </div>

      <div className="flex w-full flex-col items-center justify-center px-4 py-10 lg:w-[800px] lg:shrink-0">
        <div className="flex w-full max-w-[440px] flex-col gap-5">
          <LogoFull className="origin-left scale-[0.8] sm:scale-100" />
          {!isSupabaseConfigured && <SetupNotice />}
          {children}
        </div>
      </div>
    </div>
  );
}
