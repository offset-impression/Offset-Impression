import type { ReactNode } from "react";
import { Container, Eyebrow } from "@/components/ui/container";
import { cn } from "@/lib/utils";

/** Standard page section: eyebrow + heading on the left, content on the right/below. */
export function Section({
  eyebrow,
  title,
  intro,
  children,
  className,
  dark = false,
  id,
}: {
  eyebrow?: string;
  title?: ReactNode;
  intro?: ReactNode;
  children?: ReactNode;
  className?: string;
  dark?: boolean;
  id?: string;
}) {
  return (
    <section id={id} className={cn("py-20 md:py-28", dark && "bg-ink text-paper", className)}>
      <Container>
        {(eyebrow || title || intro) && (
          <div className="mb-12 grid reveal gap-6 md:mb-16 md:grid-cols-12">
            <div className="md:col-span-7">
              {eyebrow && (
                <Eyebrow className={dark ? "text-paper/50" : undefined}>{eyebrow}</Eyebrow>
              )}
              {title && <h2 className="mt-4 text-headline font-semibold">{title}</h2>}
            </div>
            {intro && (
              <div
                className={cn(
                  "self-end text-lg leading-relaxed md:col-span-5",
                  dark ? "text-paper/65" : "text-graphite",
                )}
              >
                {intro}
              </div>
            )}
          </div>
        )}
        <div className="reveal">{children}</div>
      </Container>
    </section>
  );
}

/** Top of an inner page. */
export function PageHero({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  intro?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="border-b border-rule paper-grain">
      <Container className="pt-16 pb-14 md:pt-24 md:pb-20">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="mt-5 max-w-4xl animate-rise text-display font-semibold">{title}</h1>
        {intro && (
          <div className="mt-6 max-w-2xl text-lg leading-relaxed text-graphite">{intro}</div>
        )}
        {children && <div className="mt-8">{children}</div>}
      </Container>
    </div>
  );
}

export function Accent({ children }: { children: ReactNode }) {
  return <span className="font-serif font-normal text-copper italic">{children}</span>;
}
