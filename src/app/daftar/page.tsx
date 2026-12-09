import type { Metadata } from "next";
import { RegistrationForm } from "@/components/registration/registration-form";
import { Container, DisplayHeading, Kicker } from "@/components/ui/primitives";
import { isSupabaseConfigured } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Daftar Member",
  description: "Formulir pendaftaran member Arzyfa FC. Gratis dan terbuka untuk semua level.",
};

const steps = ["Isi formulir ini", "Kabari admin lewat WhatsApp", "Admin menyetujui dan memberi nomor member"];

export default function RegisterPage() {
  return (
    <>
      <section className="bg-night pb-14 pt-16 text-paper sm:pt-20">
        <Container>
          <Kicker onDark>Pendaftaran member</Kicker>
          <DisplayHeading as="h1" className="mt-5 text-6xl sm:text-7xl">
            Daftar member
            <br />
            Arzyfa FC
          </DisplayHeading>
          <ol className="mt-10 grid gap-4 border-t border-night-line pt-6 sm:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step} className="flex gap-3 text-sm text-mute-dark">
                <span className="font-display text-xl leading-none text-brand">{index + 1}</span>
                {step}
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <section className="py-12 sm:py-16">
        <Container className="max-w-3xl">
          {!isSupabaseConfigured() && (
            <p className="mb-8 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <strong>Mode uji coba.</strong> Formulir ini sudah memeriksa semua isian, tapi data <strong>belum disimpan</strong>{" "}
              karena database belum disambungkan.
            </p>
          )}
          <RegistrationForm />
        </Container>
      </section>
    </>
  );
}
