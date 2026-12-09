import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { signOut } from "@/app/admin/actions";
import { AdminNav } from "@/components/admin/admin-nav";
import { Crest } from "@/components/layout/logo";
import { requireAdmin } from "@/lib/auth/admin";

// The admin area reads the login session on every request, so it's allowed to "block" (not instant).
export const instant = false;

export default function AdminPanelLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-1 flex-col lg:flex-row">
      <aside className="flex flex-col bg-night text-paper lg:sticky lg:top-0 lg:h-svh lg:w-64 lg:shrink-0">
        <div className="flex items-center justify-between gap-3 border-b border-night-line px-5 py-4">
          <Link href="/admin" className="flex items-center gap-3">
            <Crest size={36} />
            <span>
              <span className="block font-display text-xl uppercase leading-none">Arzyfa FC</span>
              <span className="mt-1 block text-[10px] font-bold uppercase tracking-[0.2em] text-mute-dark">Admin</span>
            </span>
          </Link>
          <Link href="/" className="text-xs text-mute-dark hover:text-paper lg:hidden">
            Lihat situs ↗
          </Link>
        </div>
        <AdminNav />
        <div className="border-t border-night-line px-5 py-3 lg:mt-auto lg:py-5">
          <Suspense fallback={<div className="h-10" />}>
            <AccountBox />
          </Suspense>
          <Link href="/" className="mt-3 block text-xs text-mute-dark hover:text-paper">
            Lihat situs publik ↗
          </Link>
        </div>
      </aside>

      <main className="min-w-0 flex-1 px-4 py-8 sm:px-8 lg:py-10">
        <Suspense fallback={<AdminLoading />}>
          <AdminGate>{children}</AdminGate>
        </Suspense>
      </main>
    </div>
  );
}

/** Ensures only admins see the contents. Others → login page. */
async function AdminGate({ children }: { children: ReactNode }) {
  await requireAdmin();
  return <>{children}</>;
}

async function AccountBox() {
  const { user } = await requireAdmin();
  return (
    <form action={signOut} className="flex items-center justify-between gap-3">
      <span className="min-w-0 truncate text-xs text-mute-dark" title={user.email}>
        {user.email}
      </span>
      <button type="submit" className="shrink-0 rounded-full border border-night-line px-3 py-1.5 text-xs font-semibold hover:border-paper/40">
        Keluar
      </button>
    </form>
  );
}

function AdminLoading() {
  return (
    <div aria-busy="true" aria-label="Memuat" className="space-y-4">
      <div className="h-12 w-64 animate-pulse rounded-xl bg-paper-line" />
      <div className="h-40 animate-pulse rounded-2xl bg-white" />
      <div className="h-40 animate-pulse rounded-2xl bg-white" />
    </div>
  );
}
