import Image from "next/image";
import { Container } from "@/components/ui/primitives";
import type { AffiliationsContent } from "@/lib/content/schema";
import { ecosystem, visibleAffiliates, type Organization } from "@/lib/partners";

export function Ecosystem({ affiliations }: { affiliations: AffiliationsContent }) {
  const affiliates = visibleAffiliates(affiliations);
  const hasAffiliates = affiliates.length > 0;
  return (
    <section className="border-y border-night-line bg-night text-paper">
      <Container className={hasAffiliates ? "grid md:grid-cols-2" : undefined}>
        <Group title="Kompetisi yang diikuti" orgs={ecosystem} className={hasAffiliates ? "md:border-r md:border-night-line md:pr-12" : undefined} />
        {hasAffiliates && <Group title="Afiliasi" orgs={affiliates} className="border-t border-night-line md:border-t-0 md:pl-12" />}
      </Container>
    </section>
  );
}

function Group({ title, orgs, className }: { title: string; orgs: Organization[]; className?: string }) {
  return (
    <div className={`py-12 ${className ?? ""}`}>
      <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-mute-dark">{title}</h2>
      <ul className="mt-8 flex flex-wrap items-center gap-x-12 gap-y-8">
        {orgs.map((org) => (
          <li key={org.name}>
            {org.logo ? (
              <Image
                src={org.logo}
                alt={org.name}
                className={`${org.logoHeight ?? "h-12"} w-auto opacity-85 brightness-0 invert`}
                sizes="240px"
              />
            ) : (
              <span className="block font-display text-2xl uppercase leading-none text-paper/85">{org.name}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
