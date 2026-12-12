import { Container, Eyebrow } from "@/components/ui/container";
import { CLIENTS } from "@/lib/site/clients";

/** "Trusted by" strip listing client names. */
export function ClientsStrip({ className = "" }: { className?: string }) {
  if (CLIENTS.length === 0) return null;
  return (
    <section
      aria-labelledby="clients-heading"
      className={`border-b border-rule py-10 md:py-14 ${className}`}
    >
      <Container>
        <Eyebrow id="clients-heading">Trusted by</Eyebrow>
        <ul className="mt-5 flex flex-wrap items-center gap-x-10 gap-y-4">
          {CLIENTS.map((name) => (
            <li key={name} className="font-display text-xl font-semibold text-ink/70 md:text-2xl">
              {name}
            </li>
          ))}
          <li className="text-sm text-ink/55">and many more across Pakistan</li>
        </ul>
      </Container>
    </section>
  );
}
