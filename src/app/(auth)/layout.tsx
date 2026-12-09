import { Logo } from "@/components/ui/logo";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_minmax(0,560px)]">
      <aside className="relative hidden overflow-hidden bg-ink text-paper lg:flex lg:flex-col lg:justify-between lg:p-12">
        <Logo className="text-paper [&>span:first-child]:text-paper" />
        <div className="max-w-xl">
          <p className="font-display text-headline font-semibold">
            Your quotes and orders,{" "}
            <span className="font-serif font-normal text-copper italic">in one place.</span>
          </p>
          <p className="mt-6 text-paper/60">
            Request quotations, approve artwork proofs and follow each order to delivery.
          </p>
        </div>
        <p className="font-mono text-xs tracking-widest text-paper/40 uppercase">
          Karachi · Printing &amp; Packaging
        </p>
      </aside>
      <main id="main" className="flex flex-col px-5 py-8 sm:px-10 lg:px-14 lg:py-12">
        <Logo className="lg:hidden" />
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          {children}
        </div>
      </main>
    </div>
  );
}
