"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { MAIN_NAV } from "./nav";
import { buttonClass } from "@/components/ui/button";

export function MobileMenu() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        className="grid size-11 place-items-center rounded-full text-ink hover:bg-paper-2"
      >
        <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
        <svg
          viewBox="0 0 24 24"
          className="size-6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          aria-hidden
        >
          {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 8h16M4 16h16" />}
        </svg>
      </button>
      {open &&
        createPortal(
          <div
            id="mobile-menu"
            className="fixed inset-x-0 top-16 bottom-0 z-50 animate-rise overflow-y-auto bg-paper px-5 pt-6 pb-10"
          >
            <nav aria-label="Main">
              <ul className="divide-y divide-rule border-y border-rule">
                {MAIN_NAV.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className="block py-4 font-display text-2xl font-semibold tracking-tight"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <Link
              href="/quote"
              onClick={() => setOpen(false)}
              className={buttonClass("primary", "lg", "mt-8 w-full")}
            >
              Request a quote
            </Link>
            <Link
              href="/account"
              onClick={() => setOpen(false)}
              className={buttonClass("secondary", "lg", "mt-3 w-full")}
            >
              Sign in to your account
            </Link>
          </div>,
          document.body,
        )}
    </div>
  );
}
