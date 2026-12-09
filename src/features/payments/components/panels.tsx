import { Missing } from "@/components/site/missing";
import { Badge } from "@/components/ui/badge";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { FileLink } from "@/features/admin/components/file-link";
import { formatDate } from "@/lib/format";
import { formatAmount } from "@/lib/money";
import { createClient } from "@/lib/supabase/server";

import { proofUrl, refundPayment, verifyPayment } from "../actions";
import {
  CUSTOMER_METHODS,
  METHOD_LABEL,
  PAYMENT_STATUS,
  STAFF_METHODS,
  paymentSummary,
} from "../schemas";
import { AuthorizeForm, PaymentForm, RejectForm, RevokeForm } from "./forms";

type Order = {
  id: string;
  status: string;
  currency: string;
  total: number;
  deposit_required_amount: number;
  payment_authorized_at: string | null;
};

const PAYMENT_COLUMNS =
  "id, amount, currency, method, reference, paid_on, status, proof_storage_path, customer_note, rejection_reason, created_at";

async function loadPayments(orderId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("payments")
    .select(PAYMENT_COLUMNS)
    .eq("order_id", orderId)
    .order("created_at", { ascending: false });
  return data ?? [];
}

function Summary({ order, s }: { order: Order; s: ReturnType<typeof paymentSummary> }) {
  const m = (n: number) => formatAmount(n, order.currency);
  const row = (label: string, value: string, strong = false) => (
    <div className={`flex justify-between gap-4 ${strong ? "font-semibold" : ""}`}>
      <dt className={strong ? "" : "text-graphite"}>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
  return (
    <dl className="space-y-2 text-sm" data-testid="payment-summary">
      {row("Order total", m(order.total))}
      {order.deposit_required_amount > 0 &&
        row("Deposit before production", m(order.deposit_required_amount))}
      {row("Received", m(s.paid))}
      {s.pending > 0 && row("Being checked", m(s.pending))}
      <div className="border-t border-rule pt-2">{row("Still to pay", m(s.balance), true)}</div>
    </dl>
  );
}

function PaymentRows({
  order,
  payments,
  staff,
  isAdmin,
}: {
  order: Order;
  payments: Awaited<ReturnType<typeof loadPayments>>;
  staff: boolean;
  isAdmin: boolean;
}) {
  if (!payments.length) return <p className="text-sm text-graphite">No payments yet.</p>;
  return (
    <ul className="divide-y divide-rule border-y border-rule text-sm">
      {payments.map((p) => {
        const st = PAYMENT_STATUS[p.status];
        return (
          <li key={p.id} className="space-y-1.5 py-3" data-testid="payment-row">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium">{formatAmount(p.amount, p.currency)}</span>
              <Badge tone={st.tone}>{staff ? st.staff : st.label}</Badge>
            </div>
            <p className="text-graphite">
              {METHOD_LABEL[p.method]}
              {p.reference && ` · ref ${p.reference}`}
              {p.paid_on && ` · paid ${formatDate(p.paid_on)}`} · reported{" "}
              {formatDate(p.created_at)}
            </p>
            {p.customer_note && <p className="whitespace-pre-line">{p.customer_note}</p>}
            {p.rejection_reason && <p className="text-danger">{p.rejection_reason}</p>}
            {p.proof_storage_path && (
              <FileLink label="View receipt" getUrl={proofUrl.bind(null, p.id)} />
            )}
            {isAdmin && p.status === "pending_verification" && (
              <div className="flex flex-wrap items-start gap-4 pt-1">
                <form action={verifyPayment}>
                  <input type="hidden" name="orderId" value={order.id} />
                  <input type="hidden" name="paymentId" value={p.id} />
                  <ConfirmButton
                    confirm={`Confirm ${formatAmount(p.amount, p.currency)} has arrived in the bank account?`}
                    className="rounded-full bg-ink px-4 py-1.5 text-sm text-paper"
                  >
                    Verify received
                  </ConfirmButton>
                </form>
                <RejectForm orderId={order.id} paymentId={p.id} />
              </div>
            )}
            {isAdmin && p.status === "verified" && (
              <form action={refundPayment}>
                <input type="hidden" name="orderId" value={order.id} />
                <input type="hidden" name="paymentId" value={p.id} />
                <ConfirmButton
                  confirm="Mark this payment as refunded? Record the refund itself in your bank first."
                  className="text-xs text-graphite hover:underline"
                >
                  Mark refunded
                </ConfirmButton>
              </form>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export async function CustomerPayments({ order }: { order: Order }) {
  const supabase = await createClient();
  const [payments, { data: bank }] = await Promise.all([
    loadPayments(order.id),
    supabase.from("payment_settings").select("*").maybeSingle(),
  ]);
  const s = paymentSummary(order, payments);
  const canPay = order.status !== "cancelled" && s.balance > 0;
  const hasBank = bank && (bank.account_number || bank.iban);
  return (
    <div className="space-y-6">
      <Summary order={order} s={s} />
      {order.payment_authorized_at && (
        <p className="text-sm text-ok">Payment confirmed. Thank you.</p>
      )}
      {canPay && (
        <div className="rounded-md border border-rule bg-paper-2/50 p-4 text-sm">
          <h3 className="mb-2 font-medium">Pay by bank transfer</h3>
          {hasBank ? (
            <dl className="grid gap-x-4 gap-y-1 sm:grid-cols-[9rem_1fr]">
              {bank.bank_name && (
                <>
                  <dt className="text-graphite">Bank</dt>
                  <dd>{bank.bank_name}</dd>
                </>
              )}
              {bank.account_title && (
                <>
                  <dt className="text-graphite">Account title</dt>
                  <dd>{bank.account_title}</dd>
                </>
              )}
              {bank.account_number && (
                <>
                  <dt className="text-graphite">Account number</dt>
                  <dd className="font-mono">{bank.account_number}</dd>
                </>
              )}
              {bank.iban && (
                <>
                  <dt className="text-graphite">IBAN</dt>
                  <dd className="font-mono">{bank.iban}</dd>
                </>
              )}
            </dl>
          ) : (
            <Missing what="bank details" />
          )}
          {bank?.instructions && <p className="mt-3 whitespace-pre-line">{bank.instructions}</p>}
          <p className="mt-3 text-graphite">We never ask for card details.</p>
        </div>
      )}
      <div>
        <h3 className="mb-2 text-sm font-medium">Your payments</h3>
        <PaymentRows order={order} payments={payments} staff={false} isAdmin={false} />
      </div>
      {canPay && (
        <div className="border-t border-rule pt-5">
          <h3 className="mb-3 text-sm font-medium">Made a payment? Tell us</h3>
          <PaymentForm
            orderId={order.id}
            methods={CUSTOMER_METHODS}
            suggested={s.depositDue > 0 ? String(s.depositDue) : undefined}
          />
        </div>
      )}
    </div>
  );
}

export async function StaffPayments({
  order,
  isAdmin,
  creditTerms,
}: {
  order: Order;
  isAdmin: boolean;
  creditTerms: boolean;
}) {
  const payments = await loadPayments(order.id);
  const s = paymentSummary(order, payments);
  const beforeProduction = order.status === "confirmed" || order.status === "on_hold";
  return (
    <div className="space-y-6">
      <Summary order={order} s={s} />
      <PaymentRows order={order} payments={payments} staff isAdmin={isAdmin} />
      {isAdmin && beforeProduction && (
        <div className="border-t border-rule pt-5">
          {order.payment_authorized_at ? (
            <RevokeForm orderId={order.id} />
          ) : (
            <>
              <h3 className="mb-3 text-sm font-medium">Confirm payment for production</h3>
              <AuthorizeForm orderId={order.id} creditTerms={creditTerms} />
            </>
          )}
        </div>
      )}
      {isAdmin && order.status !== "cancelled" && (
        <details className="border-t border-rule pt-5">
          <summary className="cursor-pointer text-sm font-medium">
            Record a payment received
          </summary>
          <div className="mt-4">
            <PaymentForm orderId={order.id} methods={STAFF_METHODS} staff />
          </div>
        </details>
      )}
      {!isAdmin && <p className="text-xs text-graphite">Only admins verify payments.</p>}
    </div>
  );
}
