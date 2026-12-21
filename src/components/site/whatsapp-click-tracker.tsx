"use client";

import { useEffect } from "react";

/**
 * Counts taps on any WhatsApp link (wa.me) on the public website. Sends only the page
 * path and the number tapped; the server keeps it only when it is our own number.
 */
export function WhatsAppClickTracker() {
  useEffect(() => {
    const onClick = (ev: MouseEvent) => {
      const link = (ev.target as Element | null)?.closest?.("a[href^='https://wa.me/']");
      if (!(link instanceof HTMLAnchorElement)) return;
      const to = new URL(link.href).pathname.replace(/\D/g, "");
      const body = JSON.stringify({ page: window.location.pathname, to });
      try {
        if (!navigator.sendBeacon?.("/api/track/whatsapp", body)) {
          void fetch("/api/track/whatsapp", { method: "POST", body, keepalive: true });
        }
      } catch {
        // Counting must never get in the way of the chat opening.
      }
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);
  return null;
}
