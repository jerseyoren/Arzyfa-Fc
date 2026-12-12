import { ContentImage } from "@/components/content/content-image";
import { Container, DisplayHeading, Kicker } from "@/components/ui/primitives";
import type { ClubFactsContent, ClubIntroContent } from "@/lib/content/schema";

/** Club facts list (also used on the Club page) */
export function ClubFactsList({ facts, labelWidth = "narrow" }: { facts: ClubFactsContent; labelWidth?: "narrow" | "wide" }) {
  return (
    <dl className="border-t-2 border-night">
      {facts.items.map((fact, index) => (
        <div
          key={`${fact.label}-${index}`}
          className={`grid gap-6 border-b border-paper-line py-5 ${labelWidth === "wide" ? "grid-cols-[140px_1fr] sm:grid-cols-[220px_1fr]" : "grid-cols-[120px_1fr] sm:grid-cols-[160px_1fr]"}`}
        >
          <dt className="text-sm text-mute">{fact.label}</dt>
          <dd className="font-semibold">{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Pinned section: on large screens the heading stays in place
 * while the photo and club facts scroll past it.
 */
export function ClubIntro({ content, facts }: { content: ClubIntroContent; facts: ClubFactsContent }) {
  return (
    <section className="py-20 sm:py-28">
      <Container className="grid gap-12 lg:grid-cols-[1fr_1.35fr] lg:gap-20">
        <div className="lg:sticky lg:top-[120px] lg:self-start">
          <Kicker>{content.kicker}</Kicker>
          <DisplayHeading className="mt-5 text-5xl sm:text-6xl lg:text-7xl">
            {content.titleLine1}
            {content.titleLine2 && (
              <>
                <br />
                {content.titleLine2}
              </>
            )}
          </DisplayHeading>
          <p className="mt-6 max-w-md whitespace-pre-line text-lg leading-relaxed text-night/75">{content.paragraph}</p>
        </div>

        <div>
          <figure>
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-paper-2">
              <ContentImage
                image={content.image}
                alt={content.imageAlt}
                fill
                sizes="(min-width: 1024px) 700px, 100vw"
                className="object-cover object-[center_60%]"
              />
            </div>
            {content.caption && <figcaption className="mt-3 text-sm text-mute">{content.caption}</figcaption>}
          </figure>

          <div className="mt-14">
            <ClubFactsList facts={facts} />
          </div>
        </div>
      </Container>
    </section>
  );
}
