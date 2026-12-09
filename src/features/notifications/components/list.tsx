import { EmptyState } from "@/components/app/shell";
import { formatDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

import { clearRead, markAllRead, openNotification } from "../actions";

/** The signed-in person's latest notifications (RLS: only their own). */
export async function NotificationList({ back }: { back: string }) {
  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("notifications")
    .select("id, title, body, link_path, read_at, created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  const unread = (rows ?? []).filter((r) => !r.read_at).length;
  const read = (rows ?? []).length - unread;

  if (!rows?.length)
    return <EmptyState>Nothing new. We will let you know here when something changes.</EmptyState>;

  return (
    <>
      <div className="mb-4 flex flex-wrap gap-4 text-sm">
        {unread > 0 && (
          <form action={markAllRead}>
            <button type="submit" className="text-copper hover:underline">
              Mark all as read
            </button>
          </form>
        )}
        {read > 0 && (
          <form action={clearRead}>
            <button type="submit" className="text-graphite hover:text-ink hover:underline">
              Clear read notifications
            </button>
          </form>
        )}
      </div>
      <ul
        className="divide-y divide-rule rounded-md border border-rule bg-card"
        aria-label="Notifications"
      >
        {rows.map((n) => (
          <li key={n.id} data-testid="notification">
            <form action={openNotification}>
              <input type="hidden" name="id" value={n.id} />
              <input type="hidden" name="back" value={back} />
              <button
                type="submit"
                className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-paper-2"
              >
                <span
                  aria-hidden="true"
                  className={`mt-1.5 size-2 shrink-0 rounded-full ${n.read_at ? "bg-transparent" : "bg-copper"}`}
                />
                <span className="min-w-0 flex-1">
                  <span className={`block ${n.read_at ? "" : "font-semibold"}`}>
                    {n.title}
                    {!n.read_at && <span className="sr-only"> (unread)</span>}
                  </span>
                  {n.body && <span className="block text-sm text-graphite">{n.body}</span>}
                  <span className="block text-xs text-muted">{formatDateTime(n.created_at)}</span>
                </span>
              </button>
            </form>
          </li>
        ))}
      </ul>
    </>
  );
}
