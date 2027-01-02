import type { Metadata } from "next";
import { RegistrationForm } from "@/components/registration/registration-form";
import { Container, DisplayHeading, Kicker } from "@/components/ui/primitives";
import { getMembershipOffer } from "@/lib/data/membership";
import { fintarMethod } from "@/lib/payment/fintar";
import { isPaymentPublic } from "@/lib/payment/registration-payment";

export const metadata: Metadata = {
  title: "Daftar Member",
  description: "Pendaftaran member Arzyfa FC: pilih kategori Premium, Middle, Bottom, atau Renewal.",
};

const steps = ["Pilih kategori & isi data", "Bayar sesuai total", "Admin menyetujui dan memberi nomor member"];

export default async function RegisterPage() {
  const loaded = await getMembershipOffer();
  // Once online payment is open to everyone, offer only the methods Fintar supports
  const offer = loaded && isPaymentPublic() ? { ...loaded, methods: loaded.methods.filter((method) => fintarMethod(method.code)) } : loaded;
  const isOpen = Boolean(offer?.settings.registrationOpen && offer.categories.length > 0 && offer.methods.length > 0);

  return (
    <>
      <section className="bg-night pb-14 pt-16 text-paper sm:pt-20">
        <Container>
          <Kicker onDark>Member {offer?.settings.season ?? ""}</Kicker>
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
          {offer && isOpen ? (
            <RegistrationForm offer={offer} />
          ) : (
            <div className="rounded-2xl border border-paper-line bg-white p-8">
              <h2 className="font-display text-3xl uppercase">Pendaftaran sedang ditutup</h2>
              <p className="mt-3 text-mute">
                {offer ? "Pendaftaran member belum dibuka. Pantau Instagram Arzyfa FC untuk info batch berikutnya." : "Data pendaftaran gagal dimuat. Coba muat ulang halaman ini."}
              </p>
            </div>
          )}
        </Container>
      </section>
    </>
  );
}
