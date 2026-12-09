"use client";

import { useTransition } from "react";

/** Asks the server for a short-lived signed link, then opens it. */
export function FileLink({
  label,
  getUrl,
}: {
  label: string;
  getUrl: () => Promise<string | null>;
}) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      className="text-left text-copper hover:underline disabled:opacity-60"
      onClick={() =>
        start(async () => {
          const url = await getUrl();
          if (url) window.location.href = url;
          else alert("This file could not be opened. Please try again.");
        })
      }
    >
      {pending ? "Opening…" : label}
    </button>
  );
}
