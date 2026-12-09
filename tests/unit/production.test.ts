import { describe, expect, it } from "vitest";

import { checkDeliveryProof, SHIPMENT_MOVES, shipmentSchema } from "@/features/dispatch/schemas";
import { reorderItems } from "@/features/enquiries/answers";
import {
  JOB_MOVES,
  checklistFromText,
  jobSchema,
  partnerSchema,
  qcSchema,
} from "@/features/production/schemas";

const job = {
  quantity: "",
  route: "in_house",
  partnerId: "",
  instructions: "",
  plannedStart: "",
  plannedDue: "",
  assignedTo: "",
};

describe("job cards", () => {
  it("needs a partner when made outside", () => {
    expect(jobSchema.safeParse({ ...job, route: "partner" }).success).toBe(false);
    expect(jobSchema.safeParse({ ...job, route: "partner", partnerId: "p1" }).success).toBe(true);
  });
  it("rejects a due date before the start", () => {
    const r = jobSchema.safeParse({ ...job, plannedStart: "2027-01-10", plannedDue: "2027-01-05" });
    expect(r.success).toBe(false);
  });
  it("accepts quantities with commas, not zero", () => {
    expect(jobSchema.parse({ ...job, quantity: "5,000" }).quantity).toBe("5000");
    expect(jobSchema.safeParse({ ...job, quantity: "0" }).success).toBe(false);
  });
  it("offers the moves the database allows", () => {
    expect(JOB_MOVES.planned.map((m) => m.to)).toEqual(["in_progress", "on_hold", "cancelled"]);
    expect(JOB_MOVES.completed.map((m) => m.to)).toEqual(["in_progress"]);
    expect(JOB_MOVES.cancelled).toEqual([]);
  });
});

describe("quality checks", () => {
  const qc = { result: "pass", checklist: "", inspected: "", rejected: "", notes: "" };
  it("needs notes unless it passed", () => {
    expect(qcSchema.safeParse(qc).success).toBe(true);
    expect(qcSchema.safeParse({ ...qc, result: "fail" }).success).toBe(false);
    expect(qcSchema.safeParse({ ...qc, result: "rework", notes: "Smudged" }).success).toBe(true);
  });
  it("cannot reject more than inspected", () => {
    expect(qcSchema.safeParse({ ...qc, inspected: "10", rejected: "11" }).success).toBe(false);
  });
  it("turns lines into checklist items", () => {
    expect(checklistFromText(" Colour \n\nCut size\n")).toEqual([
      { item: "Colour" },
      { item: "Cut size" },
    ]);
  });
  it("partners need a name and a sensible phone", () => {
    const p = { name: "", contactName: "", phone: "", email: "", capabilities: "" };
    expect(partnerSchema.safeParse(p).success).toBe(false);
    expect(partnerSchema.safeParse({ ...p, name: "Foil", phone: "abc" }).success).toBe(false);
    expect(partnerSchema.safeParse({ ...p, name: "Foil", phone: "+92 300 1234567" }).success).toBe(
      true,
    );
  });
});

describe("dispatch", () => {
  const s = { method: "courier", carrier: "", trackingRef: "", trackingUrl: "", note: "" };
  it("only accepts https tracking links", () => {
    expect(shipmentSchema.safeParse({ ...s, trackingUrl: "http://x.com/1" }).success).toBe(false);
    expect(shipmentSchema.safeParse({ ...s, trackingUrl: "https://x.com/1" }).success).toBe(true);
  });
  it("follows the shipment steps", () => {
    expect(SHIPMENT_MOVES.preparing).toEqual(["dispatched", "failed"]);
    expect(SHIPMENT_MOVES.delivered).toEqual([]);
  });
  it("checks delivery proof files", () => {
    expect(checkDeliveryProof({ name: "slip.pdf", size: 1000 })).toBeNull();
    expect(checkDeliveryProof({ name: "slip.exe", size: 1000 })).not.toBeNull();
    expect(checkDeliveryProof({ name: "slip.jpg", size: 11 * 1024 * 1024 })).not.toBeNull();
  });
});

describe("reorders", () => {
  it("reads the items copied from the earlier order", () => {
    const items = reorderItems({
      items: [
        {
          product_id: "p1",
          description: "Woven labels",
          specifications: { details: "Size: 2x5 cm" },
          previous_quantity: 5000,
          unit: "pcs",
          approved_artwork_version_id: "v1",
        },
      ],
    });
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      productId: "p1",
      description: "Woven labels",
      details: "Size: 2x5 cm",
      quantity: 5000,
      artworkVersionId: "v1",
    });
    expect(items[0].previousQuantity.replace(/\s/g, " ")).toBe("5,000 pcs");
  });
  it("copes with missing data", () => {
    expect(reorderItems({})).toEqual([]);
    expect(reorderItems({ items: [null, { description: "X" }] })[0].quantity).toBe(1);
  });
});
