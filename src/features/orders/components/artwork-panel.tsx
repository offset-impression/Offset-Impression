import { Badge } from "@/components/ui/badge";
import { FileLink } from "@/features/admin/components/file-link";
import { artworkDownloadUrl } from "@/features/enquiries/actions";
import { formatBytes } from "@/features/enquiries/schemas";
import { formatDateTime } from "@/lib/format";

import { artworkOpen } from "../schemas";
import { ArtworkUpload, DecisionForm } from "./forms";

export type ArtworkItem = {
  id: string;
  line_no: number;
  description: string;
  requires_artwork: boolean;
  approved_artwork_version_id: string | null;
  artworks: {
    id: string;
    artwork_versions: {
      id: string;
      version_no: number;
      kind: string;
      file_name: string;
      size_bytes: number | null;
      note: string | null;
      created_at: string;
    }[];
  } | null;
  artwork_approvals: {
    id: string;
    artwork_version_id: string;
    decision: string;
    comment: string | null;
    on_behalf_of_customer: boolean;
    created_at: string;
  }[];
};

/**
 * Per item: every version (newest first), every decision, and the actions this viewer may take.
 * "customer": approvers decide on the latest proof, anyone in the account can add a file.
 * "staff": upload proofs; admins can record a decision made by phone or in person.
 */
export function ArtworkPanel({
  orderId,
  orderStatus,
  items,
  mode,
  canDecide,
}: {
  orderId: string;
  orderStatus: string;
  items: ArtworkItem[];
  mode: "customer" | "staff";
  canDecide: boolean;
}) {
  const open = artworkOpen(orderStatus);
  const withArtwork = items.filter((i) => i.requires_artwork).sort((a, b) => a.line_no - b.line_no);
  if (!withArtwork.length)
    return <p className="text-sm text-graphite">No item on this order needs artwork.</p>;

  return (
    <ol className="space-y-8">
      {withArtwork.map((item) => {
        const versions = [...(item.artworks?.artwork_versions ?? [])].sort(
          (a, b) => b.version_no - a.version_no,
        );
        const latest = versions[0];
        const decidedLatest = item.artwork_approvals.some(
          (d) => d.artwork_version_id === latest?.id,
        );
        const awaiting = latest?.kind === "proof" && !decidedLatest && open;
        const approved = Boolean(item.approved_artwork_version_id);
        return (
          <li key={item.id} className="space-y-4" data-testid={`artwork-item-${item.line_no}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-medium">
                {item.line_no}. {item.description}
              </h3>
              {approved ? (
                <Badge tone="ok">Approved</Badge>
              ) : awaiting ? (
                <Badge tone="accent">Proof waiting for approval</Badge>
              ) : (
                <Badge tone="neutral">
                  {versions.some((v) => v.kind === "proof")
                    ? "Changes in progress"
                    : "Proof not ready yet"}
                </Badge>
              )}
            </div>

            {versions.length ? (
              <ul className="divide-y divide-rule border-y border-rule text-sm">
                {versions.map((v) => {
                  const decisions = item.artwork_approvals.filter(
                    (d) => d.artwork_version_id === v.id,
                  );
                  return (
                    <li key={v.id} className="space-y-1 py-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs text-graphite">v{v.version_no}</span>
                          <Badge tone={v.kind === "proof" ? "info" : "neutral"}>
                            {v.kind === "proof"
                              ? "Proof"
                              : mode === "customer"
                                ? "Your file"
                                : "Customer file"}
                          </Badge>
                          <FileLink
                            label={v.file_name}
                            getUrl={artworkDownloadUrl.bind(null, v.id)}
                          />
                        </span>
                        <span className="text-xs text-graphite">
                          {v.size_bytes ? `${formatBytes(v.size_bytes)} · ` : ""}
                          {formatDateTime(v.created_at)}
                        </span>
                      </div>
                      {v.note && <p className="whitespace-pre-line text-graphite">{v.note}</p>}
                      {decisions.map((d) => (
                        <p
                          key={d.id}
                          className={d.decision === "approved" ? "text-ok" : "text-danger"}
                        >
                          {d.decision === "approved" ? "Approved" : "Changes requested"}
                          {d.on_behalf_of_customer && " (recorded by our team)"} ·{" "}
                          {formatDateTime(d.created_at)}
                          {d.comment && (
                            <span className="block whitespace-pre-line text-ink-2">
                              {d.comment}
                            </span>
                          )}
                        </p>
                      ))}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-sm text-graphite">
                {mode === "customer"
                  ? "We will upload a proof here for you to check."
                  : "No files yet. Upload a proof for the customer to approve."}
              </p>
            )}

            {awaiting && latest && canDecide && (
              <DecisionForm
                orderId={orderId}
                versionId={latest.id}
                versionNo={latest.version_no}
                onBehalf={mode === "staff"}
              />
            )}
            {awaiting && mode === "customer" && !canDecide && (
              <p className="text-sm text-graphite">
                The account owner or an approver needs to approve this proof.
              </p>
            )}

            {open && item.artworks && (
              <ArtworkUpload
                artworkId={item.artworks.id}
                orderId={orderId}
                label={mode === "staff" ? "Upload a proof" : "Send us a new or corrected file"}
                noteLabel={mode === "staff" ? "Note to the customer" : "Note for our team"}
              />
            )}
            {!open && (
              <p className="text-xs text-graphite">
                Artwork is locked because production has started.
              </p>
            )}
          </li>
        );
      })}
    </ol>
  );
}
