import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { LogoMark } from "@/components/ui/Logo";
import { cn } from "@/lib/utils";

export function WelcomeBanner() {
  const stripes = [
    { left: 257, top: 151, rotate: "-rotate-8" },
    { left: 289, top: 177, rotate: "-rotate-6" },
    { left: 319, top: 204, rotate: "-rotate-4" },
    { left: 350, top: 230, rotate: "-rotate-2" },
  ];
  return (
    <section className="relative min-h-[268px] overflow-hidden rounded-[14px] bg-linear-to-r from-navy-dark via-[#1552b8] via-55% to-[#2f6fd6] text-white">
      {stripes.map((s) => (
        <span
          key={s.left}
          className={cn("absolute h-2 w-[700px] rounded bg-white/12", s.rotate)}
          style={{ left: s.left, top: s.top }}
        />
      ))}
      <div className="relative flex flex-col items-start gap-2.5 px-[34px] py-[26px]">
        <p className="text-sm font-semibold tracking-[1.68px]">WELCOME TO</p>
        <h1 className="text-[34px] font-bold leading-[40px] sm:text-[46px] sm:leading-[52px]">
          LMA Learning
          <br />
          Management System
        </h1>
        <p className="text-lg">Developing People, Building a Better Infrastructure</p>
        <Link
          href="/courses"
          className="flex h-11 items-center gap-2.5 rounded-[10px] bg-accent px-6 text-base font-semibold hover:bg-[#ec7f00]"
        >
          Start Learning
          <Icon src={"/figma/icons/arrow-right-white.svg"} size={18} />
        </Link>
      </div>
      <div className="absolute right-14 top-4 hidden md:block">
        <LogoMark size={129.5} />
      </div>
      <div className="absolute right-7 top-[172px] hidden border-l-2 border-white pr-3 md:block">
        <p className="text-lg font-semibold leading-5">
          Knowledge
          <br />
          Skill
          <br />
          Innovation
        </p>
        <p className="text-xs">for a Sustainable Future</p>
      </div>
    </section>
  );
}
