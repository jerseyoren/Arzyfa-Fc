import type { Metadata } from "next";
import { RegistrationSuccess } from "@/components/registration/registration-success";
import { Container, DisplayHeading, Kicker } from "@/components/ui/primitives";
import { getAdminWhatsAppNumber } from "@/lib/site-config";
import { isSupabaseConfigured } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Pendaftaran terkirim",
  robots: { index: false },
};

export default function RegistrationSuccessPage() {
  return (
    <>
      <section className="bg-night pb-14 pt-16 text-paper sm:pt-20">
        <Container>
          <Kicker onDark>Pendaftaran member</Kicker>
          <DisplayHeading as="h1" className="mt-5 text-6xl sm:text-7xl">
            Formulir
            <br />
            <span className="text-brand">diterima.</span>
          </DisplayHeading>
        </Container>
      </section>

      <section className="py-12 sm:py-16">
        <Container className="max-w-3xl">
          {!isSupabaseConfigured() && (
            <p className="mb-8 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <strong>Mode uji coba.</strong> Isian sudah lolos pemeriksaan, tapi <strong>belum tersimpan</strong> karena database
              belum disambungkan.
            </p>
          )}
          <RegistrationSuccess adminNumber={getAdminWhatsAppNumber()} />
        </Container>
      </section>
    </>
  );
}
