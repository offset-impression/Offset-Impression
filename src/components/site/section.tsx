import type { ReactNode } from "react";
import { Container, Eyebrow } from "@/components/ui/container";
import { cn } from "@/lib/utils";
import { PageArt, type ArtKind } from "@/components/site/page-art";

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
    <section id={id} className={cn("py-20 md:py-28", dark && "stage", className)}>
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
  art,
}: {
  eyebrow: string;
  title: ReactNode;
  intro?: ReactNode;
  children?: ReactNode;
  /** A small looping motion graphic beside the heading. */
  art?: ArtKind;
}) {
  return (
    <div className="overflow-hidden border-b border-rule paper-grain">
      <Container className="relative pt-16 pb-14 md:pt-24 md:pb-20">
        {art && (
          <PageArt
            kind={art}
            className="mx-auto mb-8 h-44 w-56 md:absolute md:top-1/2 md:right-8 md:mb-0 md:h-64 md:w-80 md:-translate-y-1/2 lg:right-12 lg:h-80 lg:w-[25rem]"
          />
        )}
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1
          className={cn(
            "mt-5 max-w-4xl animate-rise text-display font-semibold",
            art && "md:max-w-[55%]",
          )}
        >
          {title}
        </h1>
        {intro && (
          <div
            className={cn(
              "mt-6 max-w-2xl text-lg leading-relaxed text-graphite",
              art && "md:max-w-[50%]",
            )}
          >
            {intro}
          </div>
        )}
        {children && <div className="mt-8">{children}</div>}
      </Container>
    </div>
  );
}

export function Accent({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("font-serif font-normal text-copper italic", className)}>{children}</span>
  );
}
