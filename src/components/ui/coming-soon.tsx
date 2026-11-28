import { ArrowIcon, ButtonLink } from "./button";
import { Container, DisplayHeading, Kicker } from "./primitives";

/** Temporary placeholder for pages that will be built in later phases. */
export function ComingSoon({ title, description, phase }: { title: string; description: string; phase: string }) {
  return (
    <section className="flex flex-1 items-center border-b border-paper-line py-24">
      <Container className="max-w-3xl">
        <Kicker>{phase}</Kicker>
        <DisplayHeading as="h1" className="mt-5 text-6xl sm:text-7xl">
          {title}
        </DisplayHeading>
        <p className="mt-6 max-w-xl text-lg text-mute">{description}</p>
        <div className="mt-10">
          <ButtonLink href="/" variant="outline-dark">
            Kembali ke beranda <ArrowIcon />
          </ButtonLink>
        </div>
      </Container>
    </section>
  );
}
