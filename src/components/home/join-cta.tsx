import { ContentImage } from "@/components/content/content-image";
import { Parallax } from "@/components/motion/parallax";
import { ArrowIcon, ButtonLink } from "@/components/ui/button";
import { Container, DisplayHeading, Kicker } from "@/components/ui/primitives";
import type { JoinContent } from "@/lib/content/schema";
import { formatMemberId } from "@/lib/utils";

interface Step {
  title: string;
  text: string;
  memberId?: string;
}

const steps: Step[] = [
  { title: "Isi formulir", text: "Nama, nomor WhatsApp, posisi, dan foto profil." },
  { title: "Kabari admin", text: "Tekan tombol WhatsApp setelah formulir terkirim." },
  { title: "Disetujui", text: "Kamu dapat nomor member resmi, misalnya", memberId: formatMemberId(156) },
];

export function JoinCta({ content }: { content: JoinContent }) {
  return (
    <section className="relative isolate overflow-hidden bg-night text-paper">
      <Parallax speed={0.15} className="-z-10 opacity-45">
        <ContentImage image={content.image} alt="" fill sizes="100vw" className="object-cover object-[center_35%]" />
      </Parallax>
      <div className="absolute inset-0 -z-10 bg-linear-to-r from-night via-night/85 to-night/30" aria-hidden="true" />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-1/3 bg-linear-to-t from-night to-transparent" aria-hidden="true" />

      <Container className="grid gap-12 py-24 sm:py-32 lg:grid-cols-[1.1fr_1fr] lg:items-end">
        <div>
          <Kicker onDark>{content.kicker}</Kicker>
          <DisplayHeading className="mt-5 text-6xl sm:text-7xl lg:text-8xl">
            {content.titleLine1}
            {content.titleHighlight && (
              <>
                <br />
                <span className="text-brand">{content.titleHighlight}</span>
              </>
            )}
          </DisplayHeading>
          <p className="mt-6 max-w-sm text-paper/75">{content.subtitle}</p>
          <ButtonLink href="/daftar" className="mt-10">
            {content.cta} <ArrowIcon />
          </ButtonLink>
        </div>

        <ol className="border-t border-paper/20">
          {steps.map((step, index) => (
            <li key={step.title} className="grid grid-cols-[40px_1fr] gap-4 border-b border-paper/20 py-5">
              <span className="font-display text-xl text-brand">{index + 1}</span>
              <div>
                <p className="font-semibold">{step.title}</p>
                <p className="mt-1 text-sm text-paper/70">
                  {step.text}
                  {step.memberId && (
                    <>
                      {" "}
                      <span className="whitespace-nowrap font-semibold text-paper">{step.memberId}</span>.
                    </>
                  )}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
