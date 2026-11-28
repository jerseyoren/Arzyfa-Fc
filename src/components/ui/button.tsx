import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "outline-light" | "outline-dark" | "dark";

const base =
  "inline-flex h-12 items-center justify-center gap-3 rounded-full px-7 text-[13px] font-bold uppercase tracking-[0.12em] transition-colors whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary: "bg-brand text-night hover:bg-brand-hover",
  "outline-light": "border border-paper/35 text-paper hover:border-paper hover:bg-paper hover:text-night",
  "outline-dark": "border border-night/25 text-night hover:border-night hover:bg-night hover:text-paper",
  dark: "bg-night text-paper hover:bg-night-2",
};

export function buttonClasses(variant: Variant = "primary") {
  return cn(base, variants[variant]);
}

export function Button({
  variant,
  className,
  type = "button",
  ...props
}: ComponentProps<"button"> & { variant?: Variant }) {
  return <button type={type} className={cn(buttonClasses(variant), className)} {...props} />;
}

export function ButtonLink({
  variant,
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={cn(buttonClasses(variant), className)} {...props} />;
}

export function ArrowIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M2 8h11M9 4l4 4-4 4" />
    </svg>
  );
}
