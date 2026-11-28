"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Container } from "@/components/ui/primitives";
import { mainNav } from "@/lib/site-config";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";

export function SiteHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header className="sticky top-0 z-40 border-b border-night-line bg-night">
      <Container className="flex h-[72px] items-center justify-between gap-6">
        <Logo />

        <nav aria-label="Navigasi utama" className="hidden h-full md:block">
          <ul className="flex h-full items-stretch gap-8">
            {mainNav.map((item) => (
              <li key={item.href} className="flex">
                <Link
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className={cn(
                    "flex items-center border-b-2 pt-0.5 text-[13px] font-bold uppercase tracking-[0.14em] transition-colors",
                    isActive(item.href)
                      ? "border-brand text-paper"
                      : "border-transparent text-mute-dark hover:text-paper",
                  )}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden sm:block">
            <Link href="/daftar" className={buttonClasses("primary")}>
              Gabung
            </Link>
          </div>
          <button
            type="button"
            className="inline-flex size-11 items-center justify-center text-paper md:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? "Tutup menu" : "Buka menu"}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              {menuOpen ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M3 7h18M3 12h18M3 17h18" />}
            </svg>
          </button>
        </div>
      </Container>

      {menuOpen && (
        <nav id="mobile-menu" aria-label="Navigasi seluler" className="border-t border-night-line md:hidden">
          <Container className="flex flex-col py-2">
            {mainNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                aria-current={isActive(item.href) ? "page" : undefined}
                className={cn(
                  "border-b border-night-line py-4 font-display text-3xl uppercase",
                  isActive(item.href) ? "text-brand" : "text-paper",
                )}
              >
                {item.label}
              </Link>
            ))}
            <Link href="/daftar" onClick={() => setMenuOpen(false)} className={cn(buttonClasses("primary"), "my-4")}>
              Gabung jadi member
            </Link>
          </Container>
        </nav>
      )}
    </header>
  );
}
