/**
 * Facts about the business that the owner has confirmed. Everything else is
 * read from the database (company settings, catalogue) or shown as "to be added".
 * Do not add claims here without the owner's confirmation.
 */
export const CONFIRMED = {
  businessName: "Offset Impression",
  city: "Karachi",
  countryCode: "PK",
  countryName: "Pakistan",
  /** From the owner's brief: "approximately 30 years". */
  experience: "around 30 years",
  website: "https://offsetimpression.com",
  /** Given by the owner on 10 Dec 2026. */
  instagram: { handle: "@offset.impression", url: "https://www.instagram.com/offset.impression/" },
  /** Given by the owner on 30 Dec 2026. */
  tiktok: { handle: "@offset.impression", url: "https://www.tiktok.com/@offset.impression" },
  /** Given by the owner on 12 Dec 2026. */
  facebook: {
    label: "Offset Impression",
    url: "https://www.facebook.com/p/Offset-Impression-100064371180043/",
  },
} as const;
