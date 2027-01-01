import { describe, expect, it } from "vitest";

import { needsProofDecision, orderStep, paymentDue } from "@/features/orders/next-step";

type Order = Parameters<typeof orderStep>[0];
type Item = Order["order_items"][number];

const proof = (id: string, version_no: number) => ({ id, version_no, kind: "proof" });
const item = (over: Partial<Item> = {}): Item => ({
  requires_artwork: true,
  approved_artwork_version_id: null,
  artworks: { artwork_versions: [] },
  artwork_approvals: [],
  ...over,
});
const order = (over: Partial<Order> = {}): Order => ({
  status: "confirmed",
  total: 10000,
  deposit_required_amount: 4000,
  artwork_approved_at: null,
  payment_authorized_at: null,
  order_items: [item()],
  payments: [],
  ...over,
});
const paid = { payment_authorized_at: "2026-12-30T00:00:00Z" };

describe("proof decisions", () => {
  it("does not ask for approval before a proof exists", () => {
    expect(needsProofDecision(order())).toBe(false);
    expect(orderStep(order(paid))).toBe("proof_preparing");
  });
  it("asks when the latest version is an undecided proof", () => {
    const o = order({ order_items: [item({ artworks: { artwork_versions: [proof("a", 1)] } })] });
    expect(orderStep(o)).toBe("approve_proof");
  });
  it("waits for us after changes were requested or a new customer file", () => {
    const decided = item({
      artworks: { artwork_versions: [proof("a", 1)] },
      artwork_approvals: [{ artwork_version_id: "a" }],
    });
    const customerFile = item({
      artworks: { artwork_versions: [{ id: "b", version_no: 2, kind: "customer" }, proof("a", 1)] },
    });
    expect(needsProofDecision(order({ order_items: [decided] }))).toBe(false);
    expect(needsProofDecision(order({ order_items: [customerFile] }))).toBe(false);
  });
  it("is closed once production has started", () => {
    const o = order({
      status: "in_production",
      order_items: [item({ artworks: { artwork_versions: [proof("a", 1)] } })],
    });
    expect(orderStep(o)).toBe("none");
  });
});

describe("payment due before production", () => {
  it("is the deposit, or the total when there is no deposit", () => {
    expect(paymentDue(order())).toBe(4000);
    expect(paymentDue(order({ deposit_required_amount: 0 }))).toBe(10000);
  });
  it("leaves out payments received or being checked, but not rejected ones", () => {
    const pay = (amount: number, status: string) => ({ amount, status });
    expect(paymentDue(order({ payments: [pay(1000, "verified")] }))).toBe(3000);
    expect(paymentDue(order({ payments: [pay(4000, "pending_verification")] }))).toBe(0);
    expect(paymentDue(order({ payments: [pay(4000, "rejected")] }))).toBe(4000);
  });
  it("is nothing once we confirmed payment, for example on credit terms", () => {
    expect(paymentDue(order(paid))).toBe(0);
  });
  it("says we are checking a reported payment", () => {
    const o = order({
      artwork_approved_at: "2026-12-30T00:00:00Z",
      payments: [{ amount: 4000, status: "pending_verification" }],
    });
    expect(orderStep(o)).toBe("payment_check");
    expect(orderStep({ ...o, ...paid })).toBe("waiting_production");
  });
});
