import type { Metadata } from "next";
import { MemberGrid } from "@/components/members/member-grid";
import { ArrowIcon, ButtonLink } from "@/components/ui/button";
import { Container, DisplayHeading, Kicker } from "@/components/ui/primitives";
import { getPublicPlayers } from "@/lib/data/public";

export const metadata: Metadata = {
  title: "Member",
  description: "Daftar member Arzyfa FC, klub sepak bola komunitas dari Bogor.",
};

/** Public member list: name, photo, position and member number only. */
export default async function MembersPage() {
  const members = await getPublicPlayers();
  return (
    <>
      <section className="bg-night pb-14 pt-16 text-paper sm:pt-20">
        <Container>
          <Kicker onDark>Hometown Boys</Kicker>
          <DisplayHeading as="h1" className="mt-5 text-6xl sm:text-7xl lg:text-8xl">
            Member Arzyfa FC
          </DisplayHeading>
        </Container>
      </section>
      <section className="py-14 sm:py-20">
        <Container>
          {members.length === 0 ? (
            <div className="border-y border-paper-line py-16 text-center">
              <p className="text-mute">Daftar member segera diisi. Pendaftaran sudah dibuka.</p>
              <ButtonLink href="/daftar" className="mt-6">
                Daftar member <ArrowIcon />
              </ButtonLink>
            </div>
          ) : (
            <MemberGrid members={members} />
          )}
        </Container>
      </section>
    </>
  );
}
