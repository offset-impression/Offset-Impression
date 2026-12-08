import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <Link href="/" className="text-base font-bold tracking-wide text-ink">
          OFFSET IMPRESSION
        </Link>
        {/* Sign-in and account navigation arrive in Milestone 2. */}
      </div>
    </header>
  );
}
