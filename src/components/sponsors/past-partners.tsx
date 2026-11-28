import Image from "next/image";
import { Container } from "@/components/ui/primitives";
import { pastPartners } from "@/lib/sponsors";
import { cn } from "@/lib/utils";

/** Row of brands that have partnered with Arzyfa FC before (light background, centered). */
export function PastPartners() {
  if (pastPartners.length === 0) return null;

  return (
    <section aria-labelledby="past-partners-title" className="border-b border-paper-line bg-paper-2 py-14 sm:py-16">
      <Container>
        <h2 id="past-partners-title" className="text-center text-2xl font-semibold italic text-mute sm:text-[28px]">
          Partner yang pernah bekerja sama
        </h2>
        <ul className="mt-10 grid grid-cols-2 items-center gap-x-8 gap-y-10 sm:grid-cols-3 lg:grid-cols-6">
          {pastPartners.map((partner) => (
            <li key={partner.name} className="flex h-14 items-center justify-center">
              {partner.logo ? (
                <Image
                  src={partner.logo}
                  alt={partner.name}
                  sizes="200px"
                  className={cn("w-auto max-w-full object-contain", partner.logoHeight ?? "h-10")}
                />
              ) : (
                <span className="whitespace-nowrap text-center font-display text-xl uppercase tracking-[0.04em] text-night/70 xl:text-2xl">
                  {partner.name}
                </span>
              )}
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
