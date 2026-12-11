import { PageArt } from "@/components/site/page-art";
import { Logo } from "@/components/ui/logo";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_minmax(0,560px)]">
      <aside className="relative hidden overflow-hidden bg-ink text-paper lg:flex lg:flex-col lg:justify-between lg:p-12">
        <Logo className="text-paper [&>span:first-child]:text-paper" />
        {/* Printed sheet with the process colours turning on it. */}
        <div className="animate-rise self-center rounded-sm bg-paper p-6 shadow-[0_30px_60px_-30px_rgb(0_0_0/0.7)] [animation-delay:120ms]">
          <PageArt kind="rosette" className="h-56 w-72 xl:h-64 xl:w-80" />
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
          <PageArt kind="register" className="h-12 w-16" />
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 animate-rise flex-col justify-center py-10">
          {children}
        </div>
      </main>
    </div>
  );
}
