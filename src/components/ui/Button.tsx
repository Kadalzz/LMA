import Link from "next/link";
import { cn } from "@/lib/utils";

const VARIANTS = {
  primary: "bg-primary text-white hover:bg-primary-dark disabled:bg-primary/60 disabled:opacity-100",
  outline: "border border-primary bg-white text-primary hover:bg-primary-light",
  soft: "bg-primary-light text-primary hover:bg-[#d6e5fb]",
  accent: "bg-accent text-white hover:bg-[#ec7f00]",
  success: "bg-success text-white hover:bg-[#13893f]",
  danger: "bg-danger text-white hover:bg-[#c62f2b]",
  ghost: "text-ink hover:bg-canvas",
} as const;

const SIZES = {
  sm: "h-8 px-3 text-xs",
  md: "h-9 px-[18px] text-sm",
  lg: "h-12 px-[18px] text-sm",
} as const;

export type ButtonVariant = keyof typeof VARIANTS;

type Common = {
  variant?: ButtonVariant;
  size?: keyof typeof SIZES;
  className?: string;
};

export function buttonClass({ variant = "primary", size = "md", className }: Common = {}) {
  return cn(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60",
    VARIANTS[variant],
    SIZES[size],
    className,
  );
}

export function Button({
  variant,
  size,
  className,
  ...props
}: Common & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button className={buttonClass({ variant, size, className })} {...props} />;
}

export function LinkButton({
  variant,
  size,
  className,
  ...props
}: Common & React.ComponentProps<typeof Link>) {
  return <Link className={buttonClass({ variant, size, className })} {...props} />;
}
