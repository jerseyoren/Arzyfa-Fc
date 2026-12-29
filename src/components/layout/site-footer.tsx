import Link from "next/link";
import type { ReactNode } from "react";
import { Container } from "@/components/ui/primitives";
import { getSiteContent } from "@/lib/content/get";
import { ecosystem, visibleAffiliates } from "@/lib/partners";
import { helpNav, mainNav, siteConfig } from "@/lib/site-config";
import { Crest } from "./logo";

export async function SiteFooter() {
  const affiliations = await getSiteContent("affiliations");
  return (
    <footer className="mt-auto bg-night text-mute-dark">
      <Container className="grid gap-12 py-16 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="flex items-start gap-5">
          <Crest size={72} />
          <div>
            <p className="font-display text-4xl uppercase leading-none text-paper">Arzyfa FC</p>
            <p className="mt-2 text-xs font-bold uppercase tracking-[0.24em]">{siteConfig.motto}</p>
            <p className="mt-5 max-w-xs text-sm leading-relaxed">{siteConfig.tagline}</p>
          </div>
        </div>

        <FooterColumn title="Menu">
          {mainNav.map((item) => (
            <li key={item.href}>
              <Link href={item.href} className="hover:text-paper">
                {item.label}
              </Link>
            </li>
          ))}
          <li>
            <Link href="/daftar" className="hover:text-paper">
              Daftar member
            </Link>
          </li>
        </FooterColumn>

        <FooterColumn title="Bantuan">
          {helpNav.map((item) => (
            <li key={item.href}>
              <Link href={item.href} className="hover:text-paper">
                {item.label}
              </Link>
            </li>
          ))}
        </FooterColumn>

        <FooterColumn title="Ekosistem">
          {[...ecosystem, ...visibleAffiliates(affiliations)].map((org) => (
            <li key={org.name}>
              {org.name}
              <span className="block text-xs text-mute-dark/70">{org.role}</span>
            </li>
          ))}
        </FooterColumn>
      </Container>

      <div className="border-t border-night-line">
        <Container className="flex flex-col gap-2 py-6 text-xs md:flex-row md:justify-between">
          <p>
            © {siteConfig.name} · {siteConfig.city}
          </p>
          <p>Foto: {siteConfig.photoCredits.join(" · ")}</p>
        </Container>
      </div>
    </footer>
  );
}

function FooterColumn({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-paper">{title}</h2>
      <ul className="mt-5 space-y-3 text-sm">{children}</ul>
    </div>
  );
}
