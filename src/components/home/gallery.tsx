import Image, { type StaticImageData } from "next/image";
import jerseyPhoto from "@/assets/photos/home-jersey.webp";
import homeKitPhoto from "@/assets/photos/players-home-kit.webp";
import studioPhoto from "@/assets/photos/players-studio.webp";
import squadStudioPhoto from "@/assets/photos/squad-studio.webp";
import thirdKitPhoto from "@/assets/photos/squad-third-kit.webp";
import { Container, DisplayHeading, Kicker } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

interface Shot {
  src: StaticImageData;
  alt: string;
  caption: string;
  className: string;
  position?: string;
}

const shots: Shot[] = [
  {
    src: thirdKitPhoto,
    alt: "Skuad Arzyfa FC berseragam biru duduk di pinggir lapangan",
    caption: "Skuad dengan jersey biru",
    className: "md:col-span-8 aspect-[3/2]",
  },
  {
    src: homeKitPhoto,
    alt: "Empat pemain Arzyfa FC berseragam oranye",
    caption: "Jersey kandang",
    className: "md:col-span-4 aspect-[3/2] md:aspect-auto",
    position: "object-[center_30%]",
  },
  {
    src: jerseyPhoto,
    alt: "Jersey kandang Arzyfa FC berwarna oranye di gantungan",
    caption: "Jersey kandang, tampak depan",
    className: "md:col-span-4 aspect-[4/5]",
  },
  {
    src: studioPhoto,
    alt: "Tiga pemain Arzyfa FC berpose dengan bola",
    caption: "Sesi foto jersey",
    className: "md:col-span-4 aspect-[4/5]",
  },
  {
    src: squadStudioPhoto,
    alt: "Enam pemain Arzyfa FC berpose di studio",
    caption: "Sesi foto jersey",
    className: "md:col-span-4 aspect-[4/5]",
  },
];

export function Gallery() {
  return (
    <section className="py-20 sm:py-28">
      <Container>
        <Kicker>Galeri</Kicker>
        <DisplayHeading className="mt-5 text-5xl sm:text-6xl">Foto</DisplayHeading>

        <div className="mt-12 grid gap-4 md:grid-cols-12">
          {shots.map((shot) => (
            <figure key={shot.src.src} className={cn("relative overflow-hidden rounded-2xl bg-paper-2", shot.className)}>
              <Image
                src={shot.src}
                alt={shot.alt}
                fill
                placeholder="blur"
                sizes="(min-width: 768px) 50vw, 100vw"
                className={cn("object-cover", shot.position)}
              />
              <figcaption className="absolute inset-x-0 bottom-0 bg-linear-to-t from-night/75 to-transparent px-5 pb-4 pt-12 text-sm font-medium text-paper">
                {shot.caption}
              </figcaption>
            </figure>
          ))}
        </div>
      </Container>
    </section>
  );
}
