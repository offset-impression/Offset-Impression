import type { MetadataRoute } from "next";

/** Lets customers and staff add the site to their phone's home screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Offset Impression",
    short_name: "Offset Imp.",
    description: "Printing and packaging, Karachi. Enquiries, quotations, proofs and orders.",
    start_url: "/account",
    scope: "/",
    display: "standalone",
    background_color: "#0f0e0d",
    theme_color: "#0f0e0d",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "My orders", url: "/account/orders" },
      { name: "Staff dashboard", url: "/admin" },
    ],
  };
}
