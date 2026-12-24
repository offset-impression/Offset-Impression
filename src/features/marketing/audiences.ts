/**
 * Landing pages for the customer groups we market to (/for/[audience]).
 * Copy states only what we do; prices, minimums and lead times are always confirmed in
 * the quotation, so none are promised here.
 */
export type Audience = {
  slug: string;
  /** Short name for menus and links. */
  name: string;
  title: string;
  /** Second part of the heading, shown in the accent style. */
  accent: string;
  description: string;
  intro: string;
  eyebrow: string;
  /** Category the quote form opens with. */
  quoteType: string;
  /** Products shown on the page, in order. */
  products: string[];
  points: { title: string; text: string }[];
  faqs: { q: string; a: string }[];
  whatsappMessage: string;
  /** Pages for buyers outside Pakistan: export ordering steps, "worldwide" titles. */
  market?: "export";
  /** Picture for cards that link to the page (a file in /public/products, without .webp). */
  image?: string;
};

export const AUDIENCES: Audience[] = [
  {
    slug: "bakery-food-packaging",
    name: "Bakeries & food businesses",
    eyebrow: "Bakery & food packaging · Karachi",
    title: "Boxes as good as",
    accent: "what goes inside them.",
    description:
      "Custom printed bakery boxes, cake boxes, food packaging, stickers and menus for bakeries, home bakers, sweet shops and restaurants in Karachi.",
    intro:
      "Cake and pastry boxes, takeaway packaging, sealing stickers and menus, printed with your logo for bakeries, home bakers, sweet shops and restaurants.",
    quoteType: "packaging-studio",
    products: ["food-and-bakery-boxes", "custom-die-cut-stickers", "brochures-and-flyers"],
    points: [
      {
        title: "Your brand on every order",
        text: "A printed box is seen by everyone at the table. It turns each order into an advert for your bakery.",
      },
      {
        title: "Sized for your products",
        text: "Tell us what goes inside: cakes, pastries, sweets or meals. We'll quote the size and style that fits.",
      },
      {
        title: "Stickers and menus too",
        text: "Seal boxes with your own stickers and hand out printed menus, all from one printer.",
      },
    ],
    faqs: [
      {
        q: "Can you print my logo on cake boxes?",
        a: "Yes. Send us your logo or design, the box size and the quantity, and we'll send a quotation.",
      },
      {
        q: "I don't have a design. Can you help?",
        a: "Yes, tell us in your request and we'll discuss the design with you.",
      },
      {
        q: "How much does it cost?",
        a: "It depends on size, material, colours and quantity, so every job is quoted. Request a quote and we'll reply with a clear price.",
      },
    ],
    whatsappMessage: "Hello Offset Impression, I need printed bakery / food boxes.",
  },
  {
    slug: "online-brands",
    name: "Online & Instagram brands",
    eyebrow: "Packaging for online brands",
    title: "Make every unboxing",
    accent: "worth posting.",
    description:
      "Custom printed boxes, labels, stickers, hang tags and thank-you cards for online, Instagram and Daraz brands in Pakistan.",
    intro:
      "Printed boxes, product labels, stickers, hang tags and thank-you cards that make your orders look premium and get your customers talking.",
    quoteType: "packaging-studio",
    products: [
      "printed-folding-cartons",
      "custom-die-cut-stickers",
      "product-labels-on-rolls",
      "hang-tags",
      "business-cards-and-letterheads",
    ],
    points: [
      {
        title: "Look like a big brand",
        text: "Branded packaging makes a small brand feel established, and customers notice.",
      },
      {
        title: "Everything in one place",
        text: "Boxes, labels, stickers, tags and cards, printed together so your colours match.",
      },
      {
        title: "Delivered to your city",
        text: "We're in Karachi. Tell us your delivery city when you ask for a quote and we'll include delivery.",
      },
    ],
    faqs: [
      {
        q: "Do you print for small brands?",
        a: "Yes. Tell us the quantity you need and we'll quote it.",
      },
      {
        q: "Can you deliver outside Karachi?",
        a: "Yes, add your delivery city to your request and we'll include delivery in the quotation.",
      },
      {
        q: "How do I pay?",
        a: "Once you accept the quotation, the order page shows how to pay by JazzCash or bank transfer.",
      },
    ],
    whatsappMessage: "Hello Offset Impression, I need packaging for my online brand.",
  },
  {
    slug: "garment-exporters",
    name: "Garment exporters & clothing brands",
    eyebrow: "Garment labels & trims",
    title: "Labels and tags",
    accent: "ready for your buyers.",
    description:
      "Woven labels, care labels, hang tags, stickers and cartons for garment exporters and clothing brands in Karachi and across Pakistan.",
    intro:
      "Woven and care labels, hang tags, barcode stickers and printed cartons for garment manufacturers, exporters and clothing brands.",
    quoteType: "garment-labels",
    products: ["woven-labels", "hang-tags", "product-labels-on-rolls", "printed-folding-cartons"],
    points: [
      {
        title: "Made to your buyer's spec",
        text: "Send the buyer's artwork, sizes and requirements, and we quote exactly that.",
      },
      {
        title: "Trims from one supplier",
        text: "Labels, tags, stickers and cartons together, so your packing is consistent.",
      },
      {
        title: "Close to the factories",
        text: "We're in Karachi, near the city's garment industry, so samples and proofs move quickly.",
      },
    ],
    faqs: [
      {
        q: "Can you match my buyer's artwork?",
        a: "Yes. Attach the artwork or tech pack to your quote request and we'll quote to it.",
      },
      {
        q: "Do you print hang tags with barcodes?",
        a: "Tell us what each tag needs to show, including barcodes or prices, and we'll include it in the quotation.",
      },
      {
        q: "Can I approve a proof first?",
        a: "Yes. Artwork proofs are approved in your customer account before production starts.",
      },
    ],
    whatsappMessage: "Hello Offset Impression, I need garment labels / hang tags.",
  },
  {
    slug: "shops-signboards",
    name: "Shops & offices",
    eyebrow: "Signboards & business print · Karachi",
    title: "Get noticed",
    accent: "from across the street.",
    description:
      "Panaflex shop signboards, banners, standees, visiting cards, letterheads and flyers for shops, offices and events in Karachi.",
    intro:
      "Panaflex signboards, banners and standees, plus visiting cards, letterheads, brochures and flyers for shops, offices and events.",
    quoteType: "panaflex-printing",
    products: [
      "shop-signboards",
      "banners-and-standees",
      "business-cards-and-letterheads",
      "brochures-and-flyers",
    ],
    points: [
      {
        title: "Signboards that sell",
        text: "Your board is the first thing customers see. We print it bright, bold and to your size.",
      },
      {
        title: "Events and promotions",
        text: "Banners and standees for sales, launches, exhibitions and events.",
      },
      {
        title: "Your office stationery",
        text: "Visiting cards, letterheads and flyers in matching colours.",
      },
    ],
    faqs: [
      {
        q: "What size can a signboard be?",
        a: "Tell us the width and height of the space and we'll quote for it.",
      },
      {
        q: "Do you design the board?",
        a: "Send your logo and the text you want. If you need design help, mention it in your request.",
      },
      {
        q: "Where are you?",
        a: "Nazimabad Block 2, near FM Apartments, Karachi. Open Monday to Saturday.",
      },
    ],
    whatsappMessage: "Hello Offset Impression, I need a signboard / banner.",
  },
  {
    slug: "car-showrooms",
    name: "Car showrooms & dealers",
    eyebrow: "Car showrooms · Khalid Bin Waleed Road",
    title: "The D.O. books behind",
    accent: "300+ car showrooms.",
    description:
      "D.O. books, invoice and receipt books, visiting cards, letterheads, flyers and showroom signboards for car showrooms and dealers in Karachi.",
    intro:
      "We print the D.O. books used by more than 300 car showrooms on Khalid Bin Waleed Road, plus invoice and receipt books, visiting cards, letterheads and showroom signage.",
    quoteType: "commercial-print-studio",
    products: [
      "business-cards-and-letterheads",
      "brochures-and-flyers",
      "shop-signboards",
      "banners-and-standees",
      "custom-die-cut-stickers",
    ],
    points: [
      {
        title: "Trusted on Khalid Bin Waleed Road",
        text: "More than 300 car showrooms on Khalid Bin Waleed Road use D.O. books printed by us.",
      },
      {
        title: "Printed to your format",
        text: "Send us your current D.O. book or invoice layout, or tell us what you need, and we'll print it with your showroom's name and details.",
      },
      {
        title: "Everything your showroom needs",
        text: "Visiting cards, letterheads, flyers, banners and signboards, all from one printer.",
      },
    ],
    faqs: [
      {
        q: "Can you copy the format of my current D.O. book?",
        a: "Yes. Send us a photo of your current book on WhatsApp, along with the quantity, and we'll send a quotation.",
      },
      {
        q: "Do you print invoice and receipt books too?",
        a: "Yes. Tell us the size, number of copies per set and the quantity in your request.",
      },
      {
        q: "How much does it cost?",
        a: "It depends on the size, pages, copies per set and quantity, so every job is quoted. Request a quote and we'll reply with a clear price.",
      },
    ],
    whatsappMessage: "Hello Offset Impression, I need D.O. books for my car showroom.",
  },
  {
    slug: "calendars-diaries",
    name: "Calendars, diaries & greeting cards",
    eyebrow: "2027 calendars & diaries · Karachi",
    title: "Your name on their desk",
    accent: "all year long.",
    description:
      "Custom printed 2027 wall and desk calendars, diaries, greeting cards and New Year gifts for companies, banks, pharma companies and showrooms in Karachi.",
    intro:
      "Wall and desk calendars, diaries, greeting cards and envelopes printed with your logo, for clients, dealers and staff. One printer for the whole New Year order.",
    quoteType: "commercial-print-studio",
    products: ["business-cards-and-letterheads", "brochures-and-flyers", "custom-die-cut-stickers"],
    points: [
      {
        title: "Seen every single day",
        text: "A calendar or diary stays on a client's desk or wall for twelve months. Few adverts last that long.",
      },
      {
        title: "Printed with your brand",
        text: "Your logo, colours, products and contact details on every page, from a design you send or one we discuss with you.",
      },
      {
        title: "Plan the whole set together",
        text: "Calendars, diaries, greeting cards, envelopes and letterheads in one order, so everything matches.",
      },
    ],
    faqs: [
      {
        q: "Which calendars can you print?",
        a: "Wall calendars and desk calendars, in the size and number of pages you need. Tell us the type, size and quantity in your request.",
      },
      {
        q: "Can you put our logo and photos on each month?",
        a: "Yes. Send your logo and pictures, or tell us what you want to show, and we'll quote for the design and printing.",
      },
      {
        q: "When should we order?",
        a: "As early as you can, because the New Year is the busiest time for calendars. Send your request and we'll confirm the timing in the quotation.",
      },
      {
        q: "How much does it cost?",
        a: "It depends on the size, pages, paper and quantity, so every job is quoted. Request a quote and we'll reply with a clear price.",
      },
    ],
    whatsappMessage: "Hello Offset Impression, I need 2027 calendars / diaries for my company.",
  },
  {
    slug: "ramzan-eid-gift-boxes",
    name: "Ramzan & Eid gift boxes",
    eyebrow: "Ramzan & Eid packaging · Karachi",
    title: "Eid gifts deserve",
    accent: "a box to remember.",
    description:
      "Custom printed Eid gift boxes, mithai and sweets boxes, Ramzan hampers, bakery boxes, stickers and labels for sweet shops, bakeries, brands and companies in Karachi.",
    intro:
      "Gift boxes, mithai and sweets boxes, hamper packaging, sealing stickers and labels printed with your brand, for the busiest selling season of the year.",
    quoteType: "packaging-studio",
    products: [
      "food-and-bakery-boxes",
      "printed-folding-cartons",
      "custom-die-cut-stickers",
      "product-labels-on-rolls",
    ],
    points: [
      {
        title: "Your best season of the year",
        text: "Ramzan and Eid are when customers buy the most gifts and sweets. A printed box makes yours the one they remember.",
      },
      {
        title: "Boxes sized for what you sell",
        text: "Mithai, dates, bakery items, dry fruit or corporate gifts: tell us what goes inside and we'll quote the size and style that fits.",
      },
      {
        title: "Book early, sell without stress",
        text: "Packaging demand rises sharply before Ramzan. Getting your quote and design approved early keeps your stock ready for the rush.",
      },
    ],
    faqs: [
      {
        q: "Can you print Eid designs with our brand?",
        a: "Yes. Send your logo and any design ideas, or ask us to discuss the design with you, along with the box size and quantity.",
      },
      {
        q: "Do you make boxes for corporate Eid gifts?",
        a: "Yes. Companies order gift boxes and hampers for clients and staff. Tell us what the gift is and how many you need.",
      },
      {
        q: "When should we order for Eid?",
        a: "Well before Ramzan starts, because it is the busiest season for packaging. Send your request now and we'll confirm the timing in the quotation.",
      },
      {
        q: "How much does it cost?",
        a: "It depends on size, material, finish and quantity, so every job is quoted. Request a quote and we'll reply with a clear price.",
      },
    ],
    whatsappMessage: "Hello Offset Impression, I need printed Ramzan / Eid gift boxes.",
  },
  {
    slug: "clothing-labels-hang-tags",
    market: "export",
    image: "hang-tags",
    name: "Clothing labels & hang tags (worldwide)",
    eyebrow: "Garment trims · Made in Pakistan",
    title: "Woven labels and hang tags,",
    accent: "made in Karachi, shipped to you.",
    description:
      "Woven labels, care labels, hang tags, size and barcode stickers for clothing brands in the USA, UK, Europe and the Gulf, made by an offset press in Karachi, Pakistan.",
    intro:
      "For clothing, streetwear and kidswear brands anywhere: woven and care labels, printed hang tags and stickers, made to your artwork in Karachi, one of the world's big garment cities, and shipped to your door or your factory.",
    quoteType: "garment-labels",
    products: ["woven-labels", "hang-tags", "product-labels-on-rolls", "custom-die-cut-stickers"],
    points: [
      {
        title: "Inside a garment hub",
        text: "Karachi makes clothing for brands around the world, and Offset Impression has worked in printing and packaging here for around 30 years.",
      },
      {
        title: "To your exact artwork",
        text: "Send your logo, tech pack or a photo of your current label or tag. We quote that exact size, material and finish, in writing.",
      },
      {
        title: "To your door or your factory",
        text: "We pack for export and send to you, or deliver straight to your manufacturer if they are in Pakistan.",
      },
    ],
    faqs: [
      {
        q: "Do you ship labels and hang tags to the USA, UK and Europe?",
        a: "Yes. Tell us the delivery country and city in your quote request, and we send it by international courier. The courier charge is paid by the buyer and shown separately in the quotation.",
      },
      {
        q: "My clothes are made in Pakistan. Can you deliver to my factory?",
        a: "Yes. We can deliver the labels and tags to your manufacturer in Pakistan, so they arrive with your production.",
      },
      {
        q: "Can I see a proof before you print?",
        a: "Yes. You approve a digital proof before production starts. Printed samples are also available: they are paid, plus the courier charge, and quoted first.",
      },
      {
        q: "What is your minimum order and price?",
        a: "Every job is quoted for its size, material, finish and quantity. Send the details and we reply with a written quotation.",
      },
    ],
    whatsappMessage:
      "Hello Offset Impression, I'm a clothing brand and need woven labels / hang tags.",
  },
  {
    slug: "perfume-boxes",
    market: "export",
    image: "printed-folding-cartons",
    name: "Perfume & fragrance boxes",
    eyebrow: "Perfume packaging · Made in Pakistan",
    title: "Perfume boxes",
    accent: "that look as good as the scent.",
    description:
      "Printed perfume, attar and fragrance boxes, labels and stickers for brands in the UAE, Saudi Arabia, the USA, UK and Pakistan, from an offset press and die-cutter in Karachi.",
    intro:
      "Printed boxes, labels and stickers for perfume, oud, attar and body-mist brands, in Pakistan and abroad. Made to your bottle size and your artwork on our own offset press and die-cutter.",
    quoteType: "packaging-studio",
    products: ["printed-folding-cartons", "product-labels-on-rolls", "custom-die-cut-stickers"],
    points: [
      {
        title: "Cut to your bottle",
        text: "Boxes are die-cut on our own machine to the size of your bottle. Send the bottle size or a sample and we work from it.",
      },
      {
        title: "Box, label and sticker together",
        text: "Outer box, bottle label and seal sticker from one press, so colours and branding match across the set.",
      },
      {
        title: "Close to the Gulf",
        text: "Karachi is a short distance from Dubai, Sharjah, Riyadh and Jeddah. We ship to the Gulf, the USA, the UK and Europe.",
      },
    ],
    faqs: [
      {
        q: "Can you make boxes for my bottle size?",
        a: "Yes. Send the bottle height, width and depth (or the box size you use now) with your quote request.",
      },
      {
        q: "Which finishes can I ask for?",
        a: "Tell us the look you want, for example gold foil, embossing or a matt or gloss finish, and the quotation states exactly what we will make.",
      },
      {
        q: "Do you deliver to the UAE and Saudi Arabia?",
        a: "Yes. Tell us the delivery city and we send it by international courier. The courier charge is paid by the buyer and shown separately in the quotation.",
      },
      {
        q: "How much do perfume boxes cost?",
        a: "It depends on the size, board, finish and quantity, so every job is quoted. Request a quote and we reply in writing.",
      },
    ],
    whatsappMessage: "Hello Offset Impression, I need printed perfume boxes.",
  },
  {
    slug: "cosmetics-skincare-boxes",
    market: "export",
    image: "product-labels-on-rolls",
    name: "Cosmetics & skincare boxes",
    eyebrow: "Beauty packaging · Made in Pakistan",
    title: "Boxes and labels",
    accent: "for beauty and skincare brands.",
    description:
      "Printed folding cartons, product labels and stickers for cosmetics, skincare, haircare and soap brands in Pakistan, the Gulf, the USA and the UK.",
    intro:
      "Folding cartons, jar and bottle labels and seal stickers for skincare, haircare, soap and make-up brands, made to your size and artwork in Karachi.",
    quoteType: "packaging-studio",
    products: ["printed-folding-cartons", "product-labels-on-rolls", "custom-die-cut-stickers"],
    points: [
      {
        title: "A carton for every product",
        text: "Serums, creams, soaps or gift sets: each carton is die-cut to the size of your product.",
      },
      {
        title: "Labels that match the box",
        text: "Product labels on rolls and seal stickers printed with the carton, so the whole range looks consistent.",
      },
      {
        title: "Proof first, then print",
        text: "You approve a digital proof before production starts, so text, colours and codes are checked first.",
      },
    ],
    faqs: [
      {
        q: "Can you print the ingredients and barcode on the box?",
        a: "Yes. We print your artwork as supplied, including ingredient lists, barcodes and batch areas. Please check that the text meets the rules of the country where you sell.",
      },
      {
        q: "Do you ship outside Pakistan?",
        a: "Yes. Tell us the delivery country and city and we send it by international courier. The courier charge is paid by the buyer and shown separately in the quotation.",
      },
      {
        q: "What does it cost?",
        a: "Every job is quoted for its size, board, finish and quantity. Request a quote and we reply in writing.",
      },
    ],
    whatsappMessage: "Hello Offset Impression, I need cosmetics / skincare boxes and labels.",
  },
  {
    slug: "medicine-boxes",
    market: "export",
    image: "medicine-cartons",
    name: "Medicine & supplement boxes",
    eyebrow: "Pharma packaging · Made in Pakistan",
    title: "Medicine cartons and inserts,",
    accent: "printed with care.",
    description:
      "Printed medicine cartons, package inserts, leaflets and labels for pharmaceutical, nutraceutical and supplement companies in Pakistan and abroad.",
    intro:
      "Medicine and supplement cartons, package inserts and leaflets, and product labels for pharmaceutical, herbal and nutraceutical companies, printed to your approved artwork.",
    quoteType: "medical-pharmaceutical-cartons",
    products: [
      "medicine-cartons",
      "package-inserts-and-leaflets",
      "product-labels-on-rolls",
      "printed-folding-cartons",
    ],
    points: [
      {
        title: "Your approved artwork, exactly",
        text: "We print the artwork your regulatory team approved, and you sign off a proof before production.",
      },
      {
        title: "Carton and insert together",
        text: "Cartons, folded inserts and labels from one press, so a product's packaging arrives as a set.",
      },
      {
        title: "For local and export brands",
        text: "We supply companies in Pakistan and can ship to buyers abroad. Tell us where the packaging is going.",
      },
    ],
    faqs: [
      {
        q: "Do you print package inserts (leaflets)?",
        a: "Yes. Send the size, paper and folding you need with the artwork and we include them in the quotation.",
      },
      {
        q: "Can I approve the artwork before printing?",
        a: "Yes. You approve a proof before production starts, so text and codes are checked first.",
      },
      {
        q: "What does it cost?",
        a: "Every job is quoted for its size, board, finish and quantity. Request a quote and we reply in writing.",
      },
    ],
    whatsappMessage: "Hello Offset Impression, I need medicine / supplement cartons.",
  },
];

export function getAudience(slug: string) {
  return AUDIENCES.find((a) => a.slug === slug) ?? null;
}

/** Audiences for buyers in Pakistan (the default) and outside it. */
export const LOCAL_AUDIENCES = AUDIENCES.filter((a) => a.market !== "export");
export const EXPORT_AUDIENCES = AUDIENCES.filter((a) => a.market === "export");
