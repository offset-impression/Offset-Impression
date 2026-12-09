import { Container, Eyebrow } from "@/components/ui/container";
import { LinkButton } from "@/components/ui/button";
import { getCompanyProfile, whatsappLink } from "@/lib/site/company";
import { WhatsAppButton } from "./whatsapp";
import { Accent } from "./section";

/** Closing call to action used at the bottom of most pages. */
export async function QuoteCta({
  title = (
    <>
      Tell us what you need. <Accent>We&rsquo;ll quote it.</Accent>
    </>
  ),
  text = "Send your product, quantity and artwork. We reply with a clear quotation, and you decide.",
  whatsappMessage = "Hello Offset Impression, I would like a quotation.",
}: {
  title?: React.ReactNode;
  text?: string;
  whatsappMessage?: string;
}) {
  const company = await getCompanyProfile();
  return (
    <section className="bg-ink text-paper">
      <Container className="grid gap-10 py-20 md:grid-cols-12 md:py-28">
        <div className="md:col-span-8">
          <Eyebrow className="text-paper/50">Request a quote</Eyebrow>
          <h2 className="mt-4 text-headline font-semibold">{title}</h2>
          <p className="mt-5 max-w-xl text-lg text-paper/65">{text}</p>
        </div>
        <div className="flex flex-col items-start gap-3 self-end md:col-span-4 md:items-end">
          <LinkButton href="/quote" size="lg">
            Request a quote
          </LinkButton>
          <WhatsAppButton
            href={whatsappLink(company.whatsapp, whatsappMessage)}
            variant="inverse"
            size="lg"
          />
        </div>
      </Container>
    </section>
  );
}
