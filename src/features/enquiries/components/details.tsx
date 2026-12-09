import { Badge } from "@/components/ui/badge";
import { FileLink } from "@/features/admin/components/file-link";
import {
  formDefinitionSchema,
  formatAnswer,
  type FormField,
} from "@/features/catalogue/form-definition";
import { formatDateTime } from "@/lib/format";

import { artworkDownloadUrl } from "../actions";
import { ENQUIRY_STATUS, formatBytes, type EnquiryStatus } from "../schemas";

export function EnquiryStatusBadge({ status }: { status: string }) {
  const s = ENQUIRY_STATUS[status as EnquiryStatus] ?? { label: status, tone: "neutral" as const };
  return <Badge tone={s.tone}>{s.label}</Badge>;
}

/**
 * Answers labelled with the questions as they were when the enquiry was sent (form_snapshot),
 * so later changes to the product's questions do not change old enquiries.
 */
export function Answers({
  type,
  snapshot,
  specifications,
}: {
  type: string;
  snapshot: unknown;
  specifications: unknown;
}) {
  const spec = (specifications ?? {}) as Record<string, unknown>;
  let rows: [string, string][];
  if (type === "product") {
    const parsed = formDefinitionSchema.safeParse(snapshot ?? []);
    const fields: FormField[] = parsed.success ? parsed.data : [];
    const known = new Set(fields.map((f) => f.key));
    rows = [
      ...fields.map((f): [string, string] => [f.label, formatAnswer(f, spec[f.key])]),
      ...Object.entries(spec)
        .filter(([k]) => !known.has(k))
        .map(([k, v]): [string, string] => [k, formatAnswer(undefined, v)]),
    ];
  } else {
    rows = [
      ["Quantity", formatAnswer({ key: "q", label: "q", type: "number" }, spec.quantity)],
      ["Description", formatAnswer(undefined, spec.description)],
      ...Object.entries(spec)
        .filter(([k]) => !["quantity", "description"].includes(k))
        .map(([k, v]): [string, string] => [k, formatAnswer(undefined, v)]),
    ];
  }
  if (!rows.length) return <p className="text-sm text-graphite">No answers.</p>;
  return (
    <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[12rem_1fr]">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-graphite">{label}</dt>
          <dd className="whitespace-pre-line">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export type ArtworkWithVersions = {
  id: string;
  title: string;
  artwork_versions: {
    id: string;
    version_no: number;
    file_name: string;
    size_bytes: number | null;
    created_at: string;
  }[];
};

/** Files on an enquiry. Artworks whose upload never finished have no versions and are not shown. */
export function FilesList({ artworks }: { artworks: ArtworkWithVersions[] }) {
  const withFiles = artworks.filter((a) => a.artwork_versions.length);
  if (!withFiles.length) return <p className="text-sm text-graphite">No files yet.</p>;
  return (
    <ul className="divide-y divide-rule text-sm">
      {withFiles.flatMap((a) =>
        [...a.artwork_versions]
          .sort((x, y) => y.version_no - x.version_no)
          .map((v) => (
            <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <FileLink label={v.file_name} getUrl={artworkDownloadUrl.bind(null, v.id)} />
              <span className="text-xs text-graphite">
                {v.size_bytes ? formatBytes(v.size_bytes) : ""} · {formatDateTime(v.created_at)}
                {a.artwork_versions.length > 1 && ` · version ${v.version_no}`}
              </span>
            </li>
          )),
      )}
    </ul>
  );
}
