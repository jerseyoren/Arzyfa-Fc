import type { ReactNode } from "react";
import { cn, getInitials } from "@/lib/utils";

export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-10", className)}>{children}</div>;
}

/** Small label above a heading, with a short orange line. */
export function Kicker({ children, onDark = false }: { children: ReactNode; onDark?: boolean }) {
  return (
    <p
      className={cn(
        "text-xs font-bold uppercase tracking-[0.2em]",
        onDark ? "text-brand" : "text-brand-text",
      )}
    >
      {children}
    </p>
  );
}

export function DisplayHeading({
  as: Tag = "h2",
  className,
  children,
}: {
  as?: "h1" | "h2" | "h3";
  className?: string;
  children: ReactNode;
}) {
  return <Tag className={cn("font-display uppercase leading-[0.92] tracking-[0.005em]", className)}>{children}</Tag>;
}

/** Marks sections that still use fictional demo data. */
export function DemoTag({ onDark = false }: { onDark?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em]",
        onDark ? "border-night-line text-mute-dark" : "border-paper-line text-mute",
      )}
    >
      Data demo
    </span>
  );
}

const avatarSizes = {
  sm: "size-10 text-base",
  md: "size-14 text-xl",
  lg: "size-24 text-4xl",
  xl: "size-32 rounded-2xl text-5xl",
} as const;

/** Player photo, falling back to initials when there's no photo. */
export function Avatar({
  name,
  photoUrl,
  size = "md",
  tone = "default",
  className,
}: {
  name: string;
  photoUrl?: string;
  size?: keyof typeof avatarSizes;
  tone?: "default" | "brand";
  className?: string;
}) {
  const label = name.replace(/\s*\(Demo\)$/, "");
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden font-display",
        tone === "brand" ? "bg-brand text-night" : "bg-night-line text-paper",
        avatarSizes[size],
        className,
      )}
    >
      {photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- switches to next/image once Supabase Storage is configured (Phase 4)
        <img src={photoUrl} alt={`Foto ${label}`} className="size-full object-cover" />
      ) : (
        <span aria-hidden="true">{getInitials(label)}</span>
      )}
    </span>
  );
}
