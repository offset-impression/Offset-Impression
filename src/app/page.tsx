/**
 * Placeholder home page (Milestone 1). The catalogue-driven home page arrives in Milestone 3.
 * The six service lines are the ones defined by OFFSET IMPRESSION; no capabilities,
 * specifications, prices or turnaround times are stated here.
 */
const SERVICE_LINES = [
  "Packaging Studio",
  "Commercial Print Studio",
  "Panaflex Printing",
  "Medical and Pharmaceutical Cartons",
  "Garment Labels",
  "Sticker and Product Labels",
] as const;

export default function HomePage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:py-16">
      <section aria-labelledby="hero-title" className="max-w-2xl">
        <h1 id="hero-title" className="text-3xl font-bold tracking-tight sm:text-4xl">
          Printing, packaging and production in one managed service
        </h1>
        <p className="mt-4 text-lg text-ink-muted">
          Request a quotation, approve your artwork, and track your order from production to
          delivery.
        </p>
        <p className="mt-6 inline-block rounded-(--radius-control) bg-paper-muted px-3 py-2 text-sm text-ink-muted">
          Online ordering is being built and will open soon.
        </p>
      </section>

      <section aria-labelledby="services-title" className="mt-12">
        <h2 id="services-title" className="text-xl font-semibold">
          Our services
        </h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICE_LINES.map((name) => (
            <li
              key={name}
              className="rounded-(--radius-card) border border-line bg-paper p-4 font-medium"
            >
              {name}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
