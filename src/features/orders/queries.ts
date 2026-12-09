/** Order item columns shared by customer and staff pages (no internal data). */
export const ITEM_COLUMNS =
  "id, line_no, description, specifications, quantity, unit, unit_price, line_total, requires_artwork, approved_artwork_version_id, artworks(id, artwork_versions(id, version_no, kind, file_name, size_bytes, note, created_at)), artwork_approvals(id, artwork_version_id, decision, comment, on_behalf_of_customer, created_at)";

export const ORDER_COLUMNS = `id, order_number, account_id, quotation_id, status, status_before_hold, currency, subtotal, discount_amount, tax_amount, total, deposit_required_amount, delivery_address, customer_po_reference, estimated_dispatch_date, artwork_approved_at, payment_authorized_at, payment_authorization_basis, created_at, quotations(id, quotation_number, revision), order_items(${ITEM_COLUMNS}), order_events(id, event_type, message, created_at)`;

export function addressText(a: unknown) {
  if (!a || typeof a !== "object") return "To be decided";
  const x = a as Record<string, string | null>;
  return (
    [x.recipient_name, x.line1, x.line2, x.city, x.region, x.country].filter(Boolean).join(", ") ||
    "To be decided"
  );
}

/** What the customer should do next, in a few words. */
export function nextAction(o: {
  status: string;
  artwork_approved_at: string | null;
  payment_authorized_at: string | null;
}) {
  if (o.status === "confirmed" || o.status === "on_hold") {
    if (!o.artwork_approved_at) return "Check and approve the proof";
    if (!o.payment_authorized_at) return "Payment";
    return "Waiting to start production";
  }
  return "—";
}
