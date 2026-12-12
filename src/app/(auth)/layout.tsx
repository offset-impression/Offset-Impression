import { Logo } from "@/components/ui/logo";
import { LogoMark } from "@/components/ui/logo-mark";
import { WhatsAppFloat } from "@/components/site/whatsapp";
import { getCompanyProfile, whatsappLink } from "@/lib/site/company";

export default async function AuthLayout({ children }: LayoutProps<"/">) {
  const company = await getCompanyProfile();
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_minmax(0,560px)]">
      <aside className="relative hidden overflow-hidden stage lg:flex lg:flex-col lg:justify-between lg:p-12">
        <Logo className="text-paper" />
        {/* Our mark, large: it assembles itself, then keeps moving gently. */}
        <div className="relative self-center">
          <div
            aria-hidden
            className="absolute inset-[-18%] rounded-full bg-[radial-gradient(circle,rgb(255_241_0/0.12),transparent_62%)]"
          />
          <LogoMark motion="showcase" className="relative h-72 w-auto xl:h-80" />
        </div>
        <div className="max-w-xl">
          <p className="animate-rise font-display text-headline font-semibold [animation-delay:220ms]">
            Your quotes and orders,{" "}
            <span className="font-serif font-normal text-copper italic">in one place.</span>
          </p>
          <p className="mt-6 animate-rise text-paper/60 [animation-delay:320ms]">
            Request quotations, approve artwork proofs and follow each order to delivery.
          </p>
        </div>
        <p className="font-mono text-xs tracking-widest text-paper/40 uppercase">
          Karachi · Printing &amp; Packaging
        </p>
      </aside>
      <main id="main" className="flex flex-col px-5 py-8 sm:px-10 lg:px-14 lg:py-12">
        <div className="flex items-center justify-between lg:hidden">
          <Logo />
          <LogoMark motion="breathe" className="h-12 w-auto" />
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 animate-rise flex-col justify-center py-10">
          {children}
        </div>
      </main>
      <WhatsAppFloat
        href={whatsappLink(company.whatsapp, "Hello Offset Impression, I need help signing in.")}
      />
    </div>
  );
}
