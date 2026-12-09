import { Badge } from "@/components/ui/badge";
import { FileLink } from "@/features/admin/components/file-link";
import { formatDateTime } from "@/lib/format";

import { deliveryProofUrl } from "../actions";
import {
  DELIVERY_METHOD,
  type DeliveryMethod,
  SHIPMENT_STATUS,
  type ShipmentStatus,
} from "../schemas";
import { ShipmentForm, ShipmentMoveForm } from "./forms";

export const SHIPMENT_COLUMNS =
  "id, status, method, carrier_name, tracking_reference, tracking_url, dispatched_at, delivered_at, received_by_name, proof_storage_path, customer_note, created_at";

export type ShipmentRow = {
  id: string;
  status: string;
  method: string;
  carrier_name: string | null;
  tracking_reference: string | null;
  tracking_url: string | null;
  dispatched_at: string | null;
  delivered_at: string | null;
  received_by_name: string | null;
  proof_storage_path: string | null;
  customer_note: string | null;
  created_at: string;
};

function Facts({ s }: { s: ShipmentRow }) {
  const status = SHIPMENT_STATUS[s.status as ShipmentStatus];
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-2">
          <Badge tone={status?.tone ?? "neutral"}>{status?.label ?? s.status}</Badge>
          <span>{DELIVERY_METHOD[s.method as DeliveryMethod] ?? s.method}</span>
          {s.carrier_name && <span className="text-graphite">· {s.carrier_name}</span>}
        </span>
        <span className="text-xs text-graphite">
          {s.delivered_at
            ? `Delivered ${formatDateTime(s.delivered_at)}`
            : s.dispatched_at
              ? `Dispatched ${formatDateTime(s.dispatched_at)}`
              : `Added ${formatDateTime(s.created_at)}`}
        </span>
      </div>
      {s.tracking_reference && (
        <p className="mt-2">
          Tracking:{" "}
          {s.tracking_url ? (
            <a
              href={s.tracking_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-copper hover:underline"
            >
              {s.tracking_reference}
            </a>
          ) : (
            <span className="font-mono">{s.tracking_reference}</span>
          )}
        </p>
      )}
      {s.customer_note && <p className="mt-2 whitespace-pre-line">{s.customer_note}</p>}
      {s.received_by_name && <p className="mt-2">Received by {s.received_by_name}</p>}
      {s.proof_storage_path && (
        <p className="mt-2">
          <FileLink label="Delivery proof" getUrl={deliveryProofUrl.bind(null, s.id)} />
        </p>
      )}
    </>
  );
}

export function CustomerShipments({ shipments }: { shipments: ShipmentRow[] }) {
  if (!shipments.length) return null;
  return (
    <ul className="space-y-3 text-sm">
      {shipments.map((s) => (
        <li key={s.id} className="rounded-md border border-rule p-4" data-testid="shipment">
          <Facts s={s} />
        </li>
      ))}
    </ul>
  );
}

export function StaffShipments({
  orderId,
  orderStatus,
  shipments,
}: {
  orderId: string;
  orderStatus: string;
  shipments: ShipmentRow[];
}) {
  const canAdd = ["ready_for_dispatch", "dispatched"].includes(orderStatus);
  return (
    <div className="space-y-4">
      {shipments.map((s) => (
        <div
          key={s.id}
          className="rounded-md border border-rule p-4 text-sm"
          data-testid="shipment"
        >
          <Facts s={s} />
          <div className="mt-4 grid gap-6 border-t border-rule pt-4 md:grid-cols-2">
            <ShipmentMoveForm shipmentId={s.id} status={s.status as ShipmentStatus} />
            <details>
              <summary className="cursor-pointer text-copper">Edit details</summary>
              <div className="mt-3">
                <ShipmentForm
                  shipmentId={s.id}
                  initial={{
                    method: s.method,
                    carrier: s.carrier_name ?? "",
                    trackingRef: s.tracking_reference ?? "",
                    trackingUrl: s.tracking_url ?? "",
                    note: s.customer_note ?? "",
                  }}
                />
              </div>
            </details>
          </div>
        </div>
      ))}
      {canAdd ? (
        <div className={shipments.length ? "border-t border-rule pt-4" : undefined}>
          <p className="mb-3 text-sm font-medium">
            {shipments.length ? "Add another shipment" : "New shipment"}
          </p>
          <ShipmentForm
            orderId={orderId}
            initial={{ method: "courier", carrier: "", trackingRef: "", trackingUrl: "", note: "" }}
          />
        </div>
      ) : (
        !shipments.length && (
          <p className="text-sm text-graphite">
            Shipments can be added once the order has passed quality check and is ready to dispatch.
          </p>
        )
      )}
    </div>
  );
}
