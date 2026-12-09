import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function AdminPageHeader({ title, description, action, back }: { title: string; description?: string; action?: ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-8">
      {back && (
        <Link href={back.href} className="mb-4 inline-block text-sm text-mute hover:text-night">
          ← {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl uppercase leading-none sm:text-5xl">{title}</h1>
          {description && <p className="mt-2 max-w-2xl text-mute">{description}</p>}
        </div>
        {action}
      </div>
    </div>
  );
}

export function Card({ title, children, className }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl border border-paper-line bg-white p-5 sm:p-6", className)}>
      {title && <h2 className="mb-4 font-display text-2xl uppercase">{title}</h2>}
      {children}
    </section>
  );
}

type Tone = "neutral" | "brand" | "success" | "danger" | "warning";
const tones: Record<Tone, string> = {
  neutral: "bg-paper-2 text-night/70",
  brand: "bg-brand/15 text-brand-text",
  success: "bg-emerald-50 text-emerald-700",
  danger: "bg-red-50 text-red-700",
  warning: "bg-amber-50 text-amber-800",
};

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold", tones[tone])}>{children}</span>;
}

/** Filter tabs that change the ?status= parameter */
export function FilterTabs({ items, active }: { items: Array<{ href: string; label: string; value: string; count?: number }>; active: string }) {
  return (
    <nav aria-label="Filter" className="mb-6 flex flex-wrap gap-2">
      {items.map((item) => (
        <Link
          key={item.value}
          href={item.href}
          aria-current={item.value === active ? "page" : undefined}
          className={cn(
            "inline-flex h-9 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors",
            item.value === active ? "bg-night text-paper" : "border border-paper-line bg-white text-night/70 hover:border-night/40",
          )}
        >
          {item.label}
          {item.count !== undefined && <span className={cn("text-xs", item.value === active ? "text-paper/70" : "text-mute")}>{item.count}</span>}
        </Link>
      ))}
    </nav>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-paper-line bg-white px-6 py-12 text-center text-mute">{children}</p>;
}

/** Age in years from "YYYY-MM-DD" */
export function ageFrom(birthDate: string): number {
  const [year, month, day] = birthDate.split("-").map(Number);
  const now = new Date();
  let age = now.getFullYear() - year!;
  if (now.getMonth() + 1 < month! || (now.getMonth() + 1 === month && now.getDate() < day!)) age -= 1;
  return age;
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));
}

export function formatDate(isoDate: string): string {
  return new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(
    new Date(`${isoDate}T12:00:00+07:00`),
  );
}
