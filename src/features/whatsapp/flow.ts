/**
 * The WhatsApp chatbot's conversation, as a pure function: given where a customer is and
 * what they just sent, it returns the bot's replies and where they are next. No network or
 * database here, so the whole conversation is unit-tested (tests/unit/whatsapp-flow.test.ts).
 *
 * Questions, in Roman Urdu as customers write it in Karachi:
 *   product → product detail (only some products) → quantity → sample photo → name → done.
 * At "done" the webhook stores a quote request and sends the reference number.
 * The bot steps aside ("handoff") when the customer asks for a person, and the webhook
 * pauses it when staff reply from the WhatsApp Business app.
 */

export type Inbound =
  | { kind: "text"; text: string }
  /** A tap on one of the bot's buttons or list rows. */
  | { kind: "choice"; id: string; title: string }
  | { kind: "media"; mediaId: string; mimeType: string; fileName?: string; caption?: string }
  | { kind: "other" };

export type Outbound =
  | { kind: "text"; text: string }
  /** Up to 3 reply buttons (titles up to 20 characters). */
  | { kind: "buttons"; text: string; buttons: { id: string; title: string }[] }
  /** A menu of up to 10 rows (titles up to 24 characters). */
  | {
      kind: "list";
      text: string;
      button: string;
      rows: { id: string; title: string; description?: string }[];
    };

export type Step =
  "start" | "product" | "detail" | "quantity" | "sample" | "name" | "done" | "handoff";

export type Media = { mediaId: string; mimeType: string; fileName?: string };

export type Answers = {
  product?: ProductId;
  detail?: string;
  quantity?: number;
  media?: Media[];
  name?: string;
  /** The customer's first message, kept for staff (often the ad's pre-filled text). */
  firstMessage?: string;
  /** Wrong answers in a row at the current question; the bot hands over after a few. */
  misses?: number;
};

export type State = { step: Step; answers: Answers };

export type Result = {
  state: State;
  out: Outbound[];
  /** True when the answers are complete and should be saved as a quote request. */
  submit?: boolean;
};

export const MAX_MEDIA = 3;
const MAX_MISSES = 3;

type Product = {
  title: string;
  description: string;
  /** service_categories.slug, or "other". */
  requestType: string;
  /** Matches the customer's own words, e.g. the pre-filled message from an ad. */
  match: RegExp;
  detail?: { label: string; question: string; options: string[] };
};

export const PRODUCTS = {
  do_books: {
    title: "D.O. / invoice books",
    description: "Car showrooms, dealers, receipt books",
    requestType: "commercial-print-studio",
    match: /\bd\.?\s?o\.?\s*books?\b|delivery\s*order|invoice\s*book|receipt\s*book|bill\s*book/i,
    detail: {
      label: "Copies per set",
      question: "Har set mein kitni copies? (original + copies)",
      options: ["2 copies", "3 copies", "Pata nahi"],
    },
  },
  labels: {
    title: "Garment labels / tags",
    description: "Woven labels, printed labels, hang tags",
    requestType: "garment-labels",
    match: /garment|woven|hang\s*tags?|\blabels?\b.*(cloth|kapr|garment)|\btags?\b/i,
    detail: {
      label: "Label type",
      question: "Kaun sa label chahiye?",
      options: ["Woven label", "Printed label", "Hang tag"],
    },
  },
  boxes: {
    title: "Boxes / cartons",
    description: "Product boxes, food & bakery boxes",
    requestType: "packaging-studio",
    match: /\bbox(es)?\b|\bcartons?\b|dabb[ae]|packaging/i,
    detail: {
      label: "Box type",
      question: "Kis cheez ka box?",
      options: ["Food / bakery", "Product box", "Shipping carton"],
    },
  },
  medical: {
    title: "Medicine cartons",
    description: "Pharma cartons, leaflets, inserts",
    requestType: "medical-pharmaceutical-cartons",
    match: /medicine|pharma|leaflet|insert/i,
  },
  stickers: {
    title: "Stickers / labels",
    description: "Product labels on rolls, die-cut stickers",
    requestType: "sticker-product-labels",
    match: /sticker|\blabels?\b/i,
  },
  panaflex: {
    title: "Panaflex / signboards",
    description: "Shop signboards, banners, standees",
    requestType: "panaflex-printing",
    match: /pana\s*flex|sign\s*board|banner|standee/i,
  },
  cards: {
    title: "Visiting cards / flyers",
    description: "Cards, letterheads, flyers, brochures",
    requestType: "commercial-print-studio",
    match: /visiting|business\s*cards?|letter\s*head|flyers?|brochures?|pamphlet/i,
  },
  other: {
    title: "Kuch aur",
    description: "Koi aur printing ya packaging",
    requestType: "other",
    match: /$^/,
  },
} satisfies Record<string, Product>;

export type ProductId = keyof typeof PRODUCTS;

const HUMAN_ID = "human";
const SKIP_ID = "skip";
const HUMAN_WORDS =
  /\b(agent|human|insaa?n|representative|call\s*(me|karo|karein|kar\s*lo)|baat\s*kar(ni|wa))\b/i;
const RESTART_WORDS = /^\s*(menu|start|restart|shuru)\s*$/i;

const t = (text: string): Outbound => ({ kind: "text", text });

/** The product a free-text message is about, if it is clear. */
export function detectProduct(text: string): ProductId | undefined {
  // Order matters: garment labels before generic stickers/labels.
  const order: ProductId[] = [
    "do_books",
    "labels",
    "medical",
    "boxes",
    "panaflex",
    "cards",
    "stickers",
  ];
  return order.find((id) => PRODUCTS[id].match.test(text));
}

/**
 * A quantity from what customers actually type: "500", "10,000", "10k", "2 lac",
 * "5 hazar", "1.5k". Returns undefined when there is no sensible number.
 */
export function parseQuantity(text: string): number | undefined {
  const m = text
    .replace(/,/g, "")
    .match(/(\d+(?:\.\d+)?)\s*(k\b|thousand|hazaa?r|lacs?|lakhs?|lakh|million)?/i);
  if (!m) return undefined;
  const unit = (m[2] ?? "").toLowerCase();
  const factor = /^k|thousand|haz/.test(unit)
    ? 1_000
    : /^la/.test(unit)
      ? 100_000
      : unit === "million"
        ? 1_000_000
        : 1;
  const n = Math.round(Number(m[1]) * factor);
  return Number.isFinite(n) && n >= 1 && n <= 100_000_000 ? n : undefined;
}

function productMenu(intro: string): Outbound {
  return {
    kind: "list",
    text: intro,
    button: "Options dekhein",
    rows: [
      ...(Object.entries(PRODUCTS) as [ProductId, Product][]).map(([id, p]) => ({
        id: `p:${id}`,
        title: p.title,
        description: p.description,
      })),
      { id: HUMAN_ID, title: "Team se baat karein", description: "Seedha hamari team se" },
    ],
  };
}

function detailQuestion(product: ProductId): Outbound {
  const d = (PRODUCTS[product] as Product).detail!;
  return {
    kind: "buttons",
    text: d.question,
    buttons: d.options.map((o, i) => ({ id: `d:${i}`, title: o })),
  };
}

const quantityQuestion = t(
  "Kitni quantity chahiye? Sirf number likhein, jaise *500*, *5000* ya *10k*.",
);

const sampleQuestion: Outbound = {
  kind: "buttons",
  text: "Apne sample, purane design ya logo ki *photo ya PDF* bhej dein 📎\nNahi hai to *Skip* dabayein.",
  buttons: [{ id: SKIP_ID, title: "Skip" }],
};

const nameQuestion = t("Aakhri sawal: aap ka *naam* aur *business/showroom ka naam*?");

const handoffReply = t(
  "Theek hai 👍 Hamari team jald isi chat par aap se baat karegi. Shukriya sabr ka!",
);

/** Where to go after the product is known. */
function afterProduct(state: State, product: ProductId, lead: string): Result {
  const answers: Answers = { ...state.answers, product, misses: 0 };
  const p = PRODUCTS[product] as Product;
  const head = t(`${lead}*${p.title}* ✅`);
  if (p.detail) return { state: { step: "detail", answers }, out: [head, detailQuestion(product)] };
  return { state: { step: "quantity", answers }, out: [head, quantityQuestion] };
}

function miss(state: State, again: Outbound[]): Result {
  const misses = (state.answers.misses ?? 0) + 1;
  if (misses >= MAX_MISSES) {
    return {
      state: { step: "handoff", answers: { ...state.answers, misses } },
      out: [handoffReply],
    };
  }
  return { state: { ...state, answers: { ...state.answers, misses } }, out: again };
}

function addMedia(answers: Answers, m: Media): Answers {
  const media = answers.media ?? [];
  return media.length >= MAX_MEDIA ? answers : { ...answers, media: [...media, m] };
}

function textOf(input: Inbound): string {
  if (input.kind === "text") return input.text.trim();
  if (input.kind === "choice") return input.title.trim();
  if (input.kind === "media") return (input.caption ?? "").trim();
  return "";
}

export function initialState(): State {
  return { step: "start", answers: {} };
}

export function advance(state: State, input: Inbound, ctx: { profileName?: string } = {}): Result {
  const text = textOf(input);

  // Photos and files are kept whenever they arrive (up to 3), whatever the question.
  let answers = state.answers;
  if (input.kind === "media" && state.step !== "done" && state.step !== "handoff") {
    answers = addMedia(answers, {
      mediaId: input.mediaId,
      mimeType: input.mimeType,
      fileName: input.fileName,
    });
  }
  state = { ...state, answers };

  // Finished or with a person: the bot stays quiet unless the customer types "menu".
  if (state.step === "done" || state.step === "handoff") {
    if (input.kind === "text" && RESTART_WORDS.test(text)) {
      return advance(initialState(), { kind: "text", text: "" }, ctx);
    }
    return { state, out: [] };
  }

  // Asking for a person works at any point.
  if (
    (input.kind === "choice" && input.id === HUMAN_ID) ||
    (input.kind === "text" && HUMAN_WORDS.test(text))
  ) {
    return { state: { step: "handoff", answers: state.answers }, out: [handoffReply] };
  }

  switch (state.step) {
    case "start": {
      const first = (ctx.profileName ?? "").split(/\s+/)[0];
      const hello = `Assalam o Alaikum${first ? ` ${first}` : ""}! 👋\n*Offset Impression* mein khush aamdeed. 1 minute mein aap ki requirement le kar quote ke liye team tak pohncha deta hoon.`;
      const firstAnswers: Answers = {
        ...state.answers,
        firstMessage: text.slice(0, 500) || undefined,
      };
      const product = text ? detectProduct(text) : undefined;
      if (product) {
        const r = afterProduct(
          { step: "product", answers: firstAnswers },
          product,
          "Aap ko chahiye: ",
        );
        return { ...r, out: [t(hello), ...r.out] };
      }
      return {
        state: { step: "product", answers: firstAnswers },
        out: [t(hello), productMenu("Aap ko kya print karwana hai? Neeche se chunein 👇")],
      };
    }

    case "product": {
      let product: ProductId | undefined;
      if (input.kind === "choice" && input.id.startsWith("p:")) {
        const id = input.id.slice(2);
        if (id in PRODUCTS) product = id as ProductId;
      } else if (text) {
        product = detectProduct(text);
      }
      if (product) return afterProduct(state, product, "");
      return miss(state, [productMenu("Maaf kijiye, samajh nahi aaya. Neeche list se chunein 👇")]);
    }

    case "detail": {
      // A tapped option, or the customer's own words (e.g. "4 copies").
      if (!text) return miss(state, [detailQuestion(state.answers.product!)]);
      return {
        state: {
          step: "quantity",
          answers: { ...state.answers, detail: text.slice(0, 200), misses: 0 },
        },
        out: [quantityQuestion],
      };
    }

    case "quantity": {
      const quantity = text ? parseQuantity(text) : undefined;
      if (!quantity) {
        return miss(state, [t("Sirf number likhein please, jaise *1000* ya *10k* 🙏")]);
      }
      return {
        state: { step: "sample", answers: { ...state.answers, quantity, misses: 0 } },
        out: [sampleQuestion],
      };
    }

    case "sample": {
      if (input.kind === "media") {
        return {
          state: { step: "name", answers: { ...state.answers, misses: 0 } },
          out: [t("Mil gaya ✅ (aur bhi hain to bhej dein)"), nameQuestion],
        };
      }
      if (
        (input.kind === "choice" && input.id === SKIP_ID) ||
        /^\s*(skip|nahi|nahin|no)\b/i.test(text)
      ) {
        return {
          state: { step: "name", answers: { ...state.answers, misses: 0 } },
          out: [nameQuestion],
        };
      }
      return miss(state, [sampleQuestion]);
    }

    case "name": {
      if (input.kind === "media") return { state, out: [] }; // a late photo: kept, no reply
      if (text.length < 2) return miss(state, [nameQuestion]);
      return {
        state: { step: "done", answers: { ...state.answers, name: text.slice(0, 200), misses: 0 } },
        out: [],
        submit: true,
      };
    }
  }
}

/** Sent once the quote request is stored. */
export function doneMessage(name: string, reference: string): Outbound[] {
  const first = name.split(/[\s,]+/)[0];
  return [
    t(
      `Shukriya ${first}! ✅ Aap ki request *${reference}* hamein mil gayi hai.\nHamari team jald isi WhatsApp par aap ko quote bhejegi.\n\nKuch aur poochna ho to yahin likh dein.`,
    ),
  ];
}

/** Sent if storing the request failed: a person takes over. */
export const failedMessage: Outbound[] = [
  t("Shukriya! ✅ Aap ki details mil gayi hain. Hamari team jald isi chat par quote bhejegi."),
];

/** Human-readable answers for the quote request and the staff email. */
export function summarise(answers: Answers): Record<string, string> {
  const p = answers.product ? (PRODUCTS[answers.product] as Product) : undefined;
  const out: Record<string, string> = { Source: "WhatsApp chatbot" };
  if (p) out.Item = p.title;
  if (p?.detail && answers.detail) out[p.detail.label] = answers.detail;
  if (answers.firstMessage) out["First message"] = answers.firstMessage;
  return out;
}
