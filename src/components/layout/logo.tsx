import Image from "next/image";
import Link from "next/link";
import crest from "@/assets/brand/arzyfa-crest.png";
import { cn } from "@/lib/utils";

export function Crest({ size = 40, className }: { size?: number; className?: string }) {
  return (
    <Image
      src={crest}
      alt=""
      width={size}
      height={size}
      className={cn("shrink-0", className)}
      style={{ width: size, height: size }}
    />
  );
}

export function Logo({ onDark = true, crestSize = 44 }: { onDark?: boolean; crestSize?: number }) {
  return (
    <Link href="/" className="flex items-center gap-3" aria-label="Arzyfa FC, ke beranda">
      <Crest size={crestSize} />
      <span className="flex flex-col">
        <span className={cn("font-display text-2xl uppercase leading-none tracking-[0.02em]", onDark ? "text-paper" : "text-night")}>
          Arzyfa FC
        </span>
        <span className={cn("mt-1 text-[10px] font-semibold uppercase tracking-[0.24em]", onDark ? "text-mute-dark" : "text-mute")}>
          Bogor · Indonesia
        </span>
      </span>
    </Link>
  );
}
