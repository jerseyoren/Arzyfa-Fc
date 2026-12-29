import type { ReactNode } from "react";
import { Container, DisplayHeading, Kicker } from "@/components/ui/primitives";

/** Shared layout for the help pages: dark header, one readable text column. */
export function LegalPage({ title, intro, updated, children }: { title: string; intro: string; updated?: string; children: ReactNode }) {
  return (
    <>
      <section className="bg-night pb-14 pt-16 text-paper sm:pt-20">
        <Container>
          <Kicker onDark>Bantuan</Kicker>
          <DisplayHeading as="h1" className="mt-5 text-5xl sm:text-7xl">
            {title}
          </DisplayHeading>
          <p className="mt-6 max-w-2xl leading-relaxed text-mute-dark">{intro}</p>
          {updated && <p className="mt-3 text-sm text-mute-dark">Terakhir diperbarui: {updated}</p>}
        </Container>
      </section>
      <section className="py-12 sm:py-16">
        <Container>
          <div className="max-w-3xl divide-y divide-paper-line">{children}</div>
        </Container>
      </section>
    </>
  );
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="py-8 first:pt-0 last:pb-0">
      <h2 className="font-display text-2xl uppercase sm:text-3xl">{title}</h2>
      <div className="mt-4 space-y-4 leading-relaxed text-night/80 [&_a]:font-semibold [&_a]:text-night [&_a]:underline [&_a]:underline-offset-4 [&_li]:pl-1 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
        {children}
      </div>
    </section>
  );
}
