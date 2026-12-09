import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { Button, LinkButton } from "@/components/ui/button";
import { Container, Eyebrow } from "@/components/ui/container";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Logo } from "@/components/ui/logo";
import { Notice } from "@/components/ui/notice";
import { PhotoPlaceholder } from "@/components/ui/photo-placeholder";
import { OrderTracker } from "@/components/app/order-tracker";
import { ORDER_STATUS, PAYMENT_STATUS, QUOTATION_STATUS } from "@/lib/status";

export const metadata: Metadata = { title: "Design system", robots: { index: false, follow: false } };

const colours = [
  { name: "Paper", token: "bg-paper", hex: "#F4F0E8", use: "Main background" },
  { name: "Paper 2", token: "bg-paper-2", hex: "#EAE4D8", use: "Alternate sections" },
  { name: "Card", token: "bg-card", hex: "#FBF9F5", use: "Cards, inputs" },
  { name: "Ink", token: "bg-ink", hex: "#161513", use: "Text, dark sections" },
  { name: "Graphite", token: "bg-graphite", hex: "#5B5750", use: "Secondary text" },
  { name: "Rule", token: "bg-rule", hex: "#D6CFC2", use: "Lines, borders" },
  { name: "Copper", token: "bg-copper", hex: "#B4532A", use: "The one accent" },
];

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="rule-top grid gap-8 py-14 lg:grid-cols-[220px_1fr]">
      <Eyebrow>{title}</Eyebrow>
      <div>{children}</div>
    </section>
  );
}

export default function DesignSystemPage() {
  return (
    <div className="paper-grain">
      <Container className="py-10">
        <header className="flex items-center justify-between pb-16">
          <Logo />
          <Badge tone="accent">Internal · Phase 2 review</Badge>
        </header>

        <div className="max-w-4xl pb-16">
          <Eyebrow>Offset Impression 360 — Design system</Eyebrow>
          <h1 className="mt-5 text-display font-semibold">
            Ink &amp; Paper. <span className="font-serif font-normal italic text-copper">Printed with care.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-graphite">
            One accent colour, editorial typography and lots of space. Every screen of the website, customer portal and
            staff dashboard is built from these pieces.
          </p>
        </div>

        <Section id="colour" title="Colour">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
            {colours.map((c) => (
              <div key={c.name}>
                <div className={`${c.token} aspect-square rounded-sm border border-rule`} />
                <p className="mt-2 text-sm font-medium">{c.name}</p>
                <p className="font-mono text-xs text-graphite">{c.hex}</p>
                <p className="text-xs text-muted">{c.use}</p>
              </div>
            ))}
          </div>
        </Section>

        <Section id="type" title="Typography">
          <div className="space-y-8">
            <div>
              <p className="font-mono text-xs text-muted">Display · Inter Tight 600</p>
              <p className="text-display font-display font-semibold">Packaging that sells</p>
            </div>
            <div>
              <p className="font-mono text-xs text-muted">Headline · with Instrument Serif accent</p>
              <p className="text-headline font-display font-semibold">
                Labels, tags <span className="font-serif font-normal italic">&amp;</span> boxes
              </p>
            </div>
            <div>
              <p className="font-mono text-xs text-muted">Title</p>
              <p className="text-title font-display font-semibold">Custom hang tags</p>
            </div>
            <div className="max-w-2xl">
              <p className="font-mono text-xs text-muted">Body · Inter</p>
              <p className="text-lg leading-relaxed text-ink-2">
                Body text is set in Inter for clarity on every screen. Paragraphs stay short and line lengths stay
                comfortable, so customers can scan specifications quickly on a phone.
              </p>
            </div>
            <div>
              <p className="font-mono text-xs text-muted">Reference numbers · JetBrains Mono</p>
              <p className="font-mono text-lg">OI-Q-26-0042 · OI-ORD-26-0017 · PKR 57,820.00</p>
            </div>
          </div>
        </Section>

        <Section id="buttons" title="Buttons">
          <div className="flex flex-wrap items-center gap-3">
            <Button>Request a quote</Button>
            <Button variant="secondary">View products</Button>
            <Button variant="ghost">Cancel</Button>
            <Button size="sm">Small</Button>
            <Button size="lg">Large</Button>
            <Button disabled>Disabled</Button>
          </div>
          <div className="mt-6 flex flex-wrap gap-3 rounded-md bg-ink p-6">
            <LinkButton href="#" variant="inverse">On dark</LinkButton>
            <LinkButton href="#" variant="primary">Primary on dark</LinkButton>
          </div>
        </Section>

        <Section id="forms" title="Forms">
          <div className="grid max-w-2xl gap-5 sm:grid-cols-2">
            <Field label="Company" htmlFor="ds-company" optional>
              <Input id="ds-company" placeholder="e.g. Alpha Apparel" />
            </Field>
            <Field label="Quantity" htmlFor="ds-qty" hint="Approximate is fine.">
              <Input id="ds-qty" inputMode="numeric" placeholder="5,000" />
            </Field>
            <Field label="Product" htmlFor="ds-product">
              <Select id="ds-product" defaultValue="">
                <option value="" disabled>Choose…</option>
                <option>Hang tags</option>
                <option>Packaging box</option>
              </Select>
            </Field>
            <Field label="Email" htmlFor="ds-email" error="Please enter a valid email address.">
              <Input id="ds-email" aria-invalid defaultValue="name@" aria-describedby="ds-email-error" />
            </Field>
            <Field label="Notes" htmlFor="ds-notes" optional className="sm:col-span-2">
              <Textarea id="ds-notes" placeholder="Colours, finish, references…" />
            </Field>
          </div>
        </Section>

        <Section id="status" title="Status badges">
          <div className="space-y-4">
            {[ORDER_STATUS, QUOTATION_STATUS, PAYMENT_STATUS].map((group, i) => (
              <div key={i} className="flex flex-wrap gap-2">
                {Object.entries(group).map(([k, v]) => (
                  <Badge key={k} tone={v.tone}>{v.label}</Badge>
                ))}
              </div>
            ))}
          </div>
        </Section>

        <Section id="notices" title="Messages">
          <div className="grid max-w-2xl gap-3">
            <Notice tone="ok" title="Quote request received">Your reference is OI-ENQ-26-0001. We reply within one working day.</Notice>
            <Notice tone="warn" title="Receipt uploaded — awaiting verification">
              Your balance updates once our accounts team confirms the payment.
            </Notice>
            <Notice tone="danger">The email or password is not correct.</Notice>
            <Notice tone="info">Prices are confirmed in your quotation.</Notice>
          </div>
        </Section>

        <Section id="photos" title="Photo placeholders">
          <p className="mb-6 max-w-2xl text-graphite">
            Until real photographs arrive, every image area shows a clearly labelled placeholder. No stock or AI images of
            the factory, machinery or production are used.
          </p>
          <div className="grid gap-4 sm:grid-cols-3">
            <PhotoPlaceholder label="Hang tags — product photo" ratio="3/4" />
            <PhotoPlaceholder label="Perfume box — product photo" ratio="3/4" />
            <PhotoPlaceholder label="Garment labels — close-up" ratio="3/4" tone="dark" />
          </div>
        </Section>

        <Section id="card" title="Product card">
          <article className="group max-w-xs">
            <PhotoPlaceholder label="Product photo" ratio="4/3" />
            <div className="mt-4 flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold">Custom hang tags</h3>
                <p className="text-sm text-graphite">Garment branding</p>
              </div>
              <Badge tone="neutral">Example</Badge>
            </div>
          </article>
        </Section>

        <Section id="tracker" title="Order tracker">
          <div className="grid gap-10 sm:grid-cols-2">
            <div className="rounded-lg border border-rule bg-card p-6">
              <p className="mb-5 font-mono text-xs text-graphite">OI-ORD-26-0017 · example</p>
              <OrderTracker
                current="in_production"
                details={{
                  confirmed: { date: "Example date" },
                  artwork_approval: { date: "Example date", message: "Proof approved by you." },
                  in_production: { date: "Example date", message: "Printing has started." },
                }}
              />
            </div>
            <p className="text-graphite">
              Customers see clear, friendly steps with dates and short messages. Internal production notes are stored
              separately and never shown here.
            </p>
          </div>
        </Section>

        <Section id="dark" title="Dark section">
          <div className="rounded-lg bg-ink p-10 text-paper sm:p-14">
            <Eyebrow className="text-paper/50">Bulk orders</Eyebrow>
            <p className="mt-4 max-w-2xl text-headline font-semibold">
              Repeat runs for manufacturers, <span className="font-serif font-normal italic text-copper">on schedule.</span>
            </p>
            <LinkButton href="#" variant="inverse" className="mt-8">Talk to us</LinkButton>
          </div>
        </Section>
      </Container>
    </div>
  );
}
