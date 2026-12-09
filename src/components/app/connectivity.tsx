"use client";

import { useEffect } from "react";
import { useOffline } from "next/offline";

/** Registers the service worker (production only) and shows a banner while offline. */
export function Connectivity() {
  const offline = useOffline();
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
    }
  }, []);
  if (!offline) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-0 bottom-0 z-50 bg-ink px-4 py-3 text-center text-sm text-paper print:hidden"
    >
      You are offline. We will carry on as soon as the connection is back.
    </div>
  );
}
