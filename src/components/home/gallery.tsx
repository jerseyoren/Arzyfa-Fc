import { ContentImage } from "@/components/content/content-image";
import { Container, DisplayHeading, Kicker } from "@/components/ui/primitives";
import type { GalleryContent } from "@/lib/content/schema";
import { cn } from "@/lib/utils";

/**
 * Layout follows the order: the 1st photo is large (8 columns), the 2nd beside it,
 * then rows of 3 portrait photos. Repeats for more photos.
 */
function layoutFor(index: number): string {
  const position = index % 5;
  if (position === 0) return "md:col-span-8 aspect-[3/2]";
  if (position === 1) return "md:col-span-4 aspect-[3/2] md:aspect-auto";
  return "md:col-span-4 aspect-[4/5]";
}

export function Gallery({ content }: { content: GalleryContent }) {
  if (content.items.length === 0) return null;
  return (
    <section className="py-20 sm:py-28">
      <Container>
        <Kicker>{content.kicker}</Kicker>
        <DisplayHeading className="mt-5 text-5xl sm:text-6xl">{content.title}</DisplayHeading>

        <div className="mt-12 grid gap-4 md:grid-cols-12">
          {content.items.map((shot, index) => (
            <figure key={`${shot.image}-${index}`} className={cn("relative min-h-56 overflow-hidden rounded-2xl bg-paper-2", layoutFor(index))}>
              <ContentImage
                image={shot.image}
                alt={shot.alt}
                fill
                sizes="(min-width: 768px) 50vw, 100vw"
                className="object-cover object-[center_30%]"
              />
              {shot.caption && (
                <figcaption className="absolute inset-x-0 bottom-0 bg-linear-to-t from-night/75 to-transparent px-5 pb-4 pt-12 text-sm font-medium text-paper">
                  {shot.caption}
                </figcaption>
              )}
            </figure>
          ))}
        </div>
      </Container>
    </section>
  );
}
