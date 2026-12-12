"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const items = [
  { href: "/admin", label: "Ringkasan" },
  { href: "/admin/pendaftaran", label: "Pendaftaran" },
  { href: "/admin/keanggotaan", label: "Kategori & harga" },
  { href: "/admin/member", label: "Member" },
  { href: "/admin/pertandingan", label: "Pertandingan" },
  { href: "/admin/konten", label: "Konten situs" },
];

export function AdminNav() {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  return (
    <nav aria-label="Menu admin" className="overflow-x-auto px-3 py-3 lg:py-5">
      <ul className="flex gap-1 lg:flex-col">
        {items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={cn(
                "block whitespace-nowrap rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors",
                isActive(item.href) ? "bg-brand text-night" : "text-mute-dark hover:bg-night-2 hover:text-paper",
              )}
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
