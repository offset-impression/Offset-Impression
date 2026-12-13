import { describe, expect, it } from "vitest";

import {
  advance,
  detectProduct,
  doneMessage,
  initialState,
  parseQuantity,
  summarise,
  type Inbound,
  type State,
} from "@/features/whatsapp/flow";
import { readWebhook } from "@/features/whatsapp/webhook";

const text = (t: string): Inbound => ({ kind: "text", text: t });
const tap = (id: string, title = id): Inbound => ({ kind: "choice", id, title });
const photo = (id: string): Inbound => ({ kind: "media", mediaId: id, mimeType: "image/jpeg" });

/** Runs a whole conversation and returns the final state and every reply. */
function chat(inputs: Inbound[], start: State = initialState()) {
  let state = start;
  const replies: string[] = [];
  let submitted = false;
  for (const input of inputs) {
    const r = advance(state, input, { profileName: "Ali Khan" });
    state = r.state;
    replies.push(...r.out.map((o) => o.text));
    submitted ||= Boolean(r.submit);
  }
  return { state, replies, submitted };
}

describe("detectProduct", () => {
  it("recognises the ads' pre-filled messages", () => {
    expect(detectProduct("Hello Offset Impression, I need D.O. books for my car showroom.")).toBe(
      "do_books",
    );
    expect(detectProduct("Hello Offset Impression, I need garment labels / hang tags.")).toBe(
      "labels",
    );
  });
  it("recognises common words and leaves unclear messages alone", () => {
    expect(detectProduct("bakery ke box chahiye")).toBe("boxes");
    expect(detectProduct("dukaan ka panaflex")).toBe("panaflex");
    expect(detectProduct("product stickers")).toBe("stickers");
    expect(detectProduct("Hi")).toBeUndefined();
    expect(detectProduct("I'd like a quote")).toBeUndefined();
  });
});

describe("parseQuantity", () => {
  it.each([
    ["500", 500],
    ["10,000 pcs", 10000],
    ["10k", 10000],
    ["1.5k", 1500],
    ["2 lac", 200000],
    ["5 hazar", 5000],
    ["around 300 books", 300],
  ])("%s → %d", (input, expected) => expect(parseQuantity(input)).toBe(expected));
  it("rejects text without a usable number", () => {
    expect(parseQuantity("pata nahi")).toBeUndefined();
    expect(parseQuantity("0")).toBeUndefined();
  });
});

describe("conversation", () => {
  it("D.O. ad: product detected, copies, quantity, photo, name, then submit", () => {
    const { state, submitted, replies } = chat([
      text("Hello Offset Impression, I need D.O. books for my car showroom."),
      tap("d:1", "3 copies"),
      text("20 books"),
      photo("m1"),
      text("Ali, Ali Motors"),
    ]);
    expect(replies[0]).toContain("Assalam o Alaikum Ali");
    expect(submitted).toBe(true);
    expect(state.step).toBe("done");
    expect(state.answers).toMatchObject({
      product: "do_books",
      detail: "3 copies",
      quantity: 20,
      name: "Ali, Ali Motors",
      media: [{ mediaId: "m1", mimeType: "image/jpeg" }],
    });
    expect(summarise(state.answers)).toMatchObject({
      Source: "WhatsApp chatbot",
      Item: "D.O. / invoice books",
      "Copies per set": "3 copies",
    });
  });

  it("unclear first message: shows the menu, then follows the chosen product", () => {
    const first = advance(initialState(), text("Hi"));
    expect(first.state.step).toBe("product");
    expect(first.out.at(-1)?.kind).toBe("list");
    const { state, submitted } = chat(
      [tap("p:panaflex"), text("2"), tap("skip", "Skip"), text("Sara")],
      first.state,
    );
    expect(submitted).toBe(true);
    expect(state.answers.product).toBe("panaflex");
    expect(state.answers.quantity).toBe(2);
  });

  it("asks again for a bad quantity and hands over after three misses", () => {
    const start: State = { step: "quantity", answers: { product: "stickers" } };
    const one = advance(start, text("pata nahi"));
    expect(one.state.step).toBe("quantity");
    const three = chat([text("?"), text("??")], one.state);
    expect(three.state.step).toBe("handoff");
  });

  it("hands over when the customer asks for a person, then stays quiet", () => {
    const r = advance({ step: "quantity", answers: {} }, text("mujhe call karein please"));
    expect(r.state.step).toBe("handoff");
    expect(advance(r.state, text("hello?")).out).toEqual([]);
  });

  it("restarts from a finished chat when the customer types menu", () => {
    const r = advance({ step: "done", answers: { product: "boxes" } }, text("menu"));
    expect(r.state.step).toBe("product");
    expect(r.state.answers.product).toBeUndefined();
  });

  it("keeps at most three photos", () => {
    const { state } = chat([photo("a"), photo("b"), photo("c"), photo("d")], {
      step: "name",
      answers: {},
    });
    expect(state.answers.media?.map((m) => m.mediaId)).toEqual(["a", "b", "c"]);
  });

  it("thanks the customer with the reference", () => {
    expect(doneMessage("Ali, Ali Motors", "QR-0001")[0]?.text).toContain("Shukriya Ali! ✅");
  });
});

describe("readWebhook", () => {
  const PHONE_ID = "123456789";
  const wrap = (field: string, value: object) => ({
    object: "whatsapp_business_account",
    entry: [
      {
        id: "1",
        changes: [{ field, value: { metadata: { phone_number_id: PHONE_ID }, ...value } }],
      },
    ],
  });

  it("reads text, button replies and photos with the customer's name", () => {
    const { messages } = readWebhook(
      wrap("messages", {
        contacts: [{ wa_id: "923001234567", profile: { name: "Ali Khan" } }],
        messages: [
          {
            id: "w1",
            from: "923001234567",
            type: "text",
            text: { body: "Hi" },
            referral: { headline: "D.O. books" },
          },
          {
            id: "w2",
            from: "923001234567",
            type: "interactive",
            interactive: { type: "button_reply", button_reply: { id: "d:0", title: "2 copies" } },
          },
          {
            id: "w3",
            from: "923001234567",
            type: "image",
            image: { id: "m9", mime_type: "image/jpeg" },
          },
        ],
      }),
      PHONE_ID,
    );
    expect(messages.map((m) => m.input)).toEqual([
      { kind: "text", text: "Hi" },
      { kind: "choice", id: "d:0", title: "2 copies" },
      {
        kind: "media",
        mediaId: "m9",
        mimeType: "image/jpeg",
        fileName: undefined,
        caption: undefined,
      },
    ]);
    expect(messages[0]?.profileName).toBe("Ali Khan");
    expect(messages[0]?.fromAd?.headline).toBe("D.O. books");
  });

  it("reads staff replies from the WhatsApp app", () => {
    const { echoes } = readWebhook(
      wrap("smb_message_echoes", {
        message_echoes: [
          {
            id: "e1",
            from: "923700699564",
            to: "923001234567",
            type: "text",
            text: { body: "Ji" },
          },
        ],
      }),
      PHONE_ID,
    );
    expect(echoes).toEqual([{ id: "e1", to: "923001234567", logKind: "text", logBody: "Ji" }]);
  });

  it("ignores other phone numbers and other payloads", () => {
    const other = readWebhook(
      wrap("messages", {
        messages: [{ id: "x", from: "923001234567", type: "text", text: { body: "Hi" } }],
      }),
      "999",
    );
    expect(other.messages).toEqual([]);
    expect(readWebhook({ object: "page" }, PHONE_ID).messages).toEqual([]);
  });
});
