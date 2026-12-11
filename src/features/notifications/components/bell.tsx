import Link from "next/link";

import { createClient } from "@/lib/supabase/server";

/** Header link to the notifications page, with the number of unread ones. */
export async function NotificationBell({ href }: { href: string }) {
  const supabase = await createClient();
  const { count } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .is("read_at", null);
  const n = count ?? 0;
  return (
    <Link
      href={href}
      className="relative inline-flex h-8 items-center gap-1.5 rounded-full border border-rule px-3 text-sm text-graphite hover:border-ink hover:text-ink"
      aria-label={n ? `Notifications, ${n} unread` : "Notifications"}
    >
      <svg
        aria-hidden="true"
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
        <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
      </svg>
      {n > 0 && (
        <span className="min-w-5 rounded-full bg-copper px-1.5 text-center font-mono text-xs text-on-copper">
          {n > 99 ? "99+" : n}
        </span>
      )}
    </Link>
  );
}
