import { Container } from "./primitives";

/** Placeholder shown for an instant while page data loads. */
export function PageHeaderSkeleton() {
  return (
    <div aria-busy="true" aria-label="Memuat">
      <section className="bg-night pb-14 pt-16 sm:pt-20">
        <Container>
          <div className="h-3 w-28 animate-pulse rounded-full bg-night-line" />
          <div className="mt-6 h-16 w-3/4 max-w-xl animate-pulse rounded-xl bg-night-line sm:h-24" />
          <div className="mt-4 h-16 w-1/2 max-w-md animate-pulse rounded-xl bg-night-line sm:h-24" />
        </Container>
      </section>
      <section className="py-14">
        <Container className="space-y-3">
          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className="h-14 animate-pulse rounded-xl bg-paper-2" />
          ))}
        </Container>
      </section>
    </div>
  );
}
