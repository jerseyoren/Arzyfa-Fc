import Image from "next/image";
import { Container } from "@/components/ui/primitives";
import { affiliates, ecosystem, type Organization } from "@/lib/partners";

export function Ecosystem() {
  return (
    <section className="border-y border-night-line bg-night text-paper">
      <Container className="grid md:grid-cols-2">
        <Group title="Kompetisi yang diikuti" orgs={ecosystem} className="md:border-r md:border-night-line md:pr-12" />
        <Group title="Afiliasi" orgs={affiliates} className="border-t border-night-line md:border-t-0 md:pl-12" />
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
