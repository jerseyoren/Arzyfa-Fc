import { ContentLogo } from "@/components/content/content-logo";
import { Container } from "@/components/ui/primitives";
import type { PastPartnersContent } from "@/lib/content/schema";

/** Row of brands that have partnered with Arzyfa FC before (light background, centered). */
export function PastPartners({ content }: { content: PastPartnersContent }) {
  if (content.items.length === 0) return null;

  return (
    <section aria-labelledby="past-partners-title" className="border-b border-paper-line bg-paper-2 py-14 sm:py-16">
      <Container>
        <h2 id="past-partners-title" className="text-center text-2xl font-semibold italic text-mute sm:text-[28px]">
          {content.title}
        </h2>
        <ul className="mt-10 grid grid-cols-2 items-center gap-x-8 gap-y-10 sm:grid-cols-3 lg:grid-cols-6">
          {content.items.map((partner, index) => (
            <li key={`${partner.name}-${index}`} className="flex h-14 items-center justify-center">
              {partner.logo ? (
                <ContentLogo logo={partner.logo} alt={partner.name} size="lg" />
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
