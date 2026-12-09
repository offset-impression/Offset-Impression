import { formatDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

/** Staff-only notes on a record (append-only in the database). */
export async function NotesList({
  entityType,
  entityId,
}: {
  entityType: string;
  entityId: string;
}) {
  const supabase = await createClient();
  const { data: notes } = await supabase
    .from("internal_notes")
    .select("id, body, author_id, created_at")
    .eq("entity_type", entityType)
    .eq("entity_id", entityId)
    .order("created_at");
  const ids = [...new Set((notes ?? []).map((n) => n.author_id))];
  const { data: people } = ids.length
    ? await supabase.from("profiles").select("id, full_name, email").in("id", ids)
    : { data: [] };
  const name = new Map((people ?? []).map((p) => [p.id, p.full_name || p.email || "Staff"]));
  if (!notes?.length) return <p className="text-sm text-graphite">No notes yet.</p>;
  return (
    <ul className="space-y-3">
      {notes.map((n) => (
        <li key={n.id} className="rounded-md bg-paper-2/60 p-3 text-sm">
          <p className="whitespace-pre-line">{n.body}</p>
          <p className="mt-1.5 text-xs text-graphite">
            {name.get(n.author_id) ?? "Staff"} · {formatDateTime(n.created_at)}
          </p>
        </li>
      ))}
    </ul>
  );
}
