import { cn } from "@/lib/utils";
import { buttonClass } from "@/components/ui/button";

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      className={cn("size-[1.1em]", className)}
      fill="currentColor"
    >
      <path d="M12 2.2a9.8 9.8 0 0 0-8.4 14.9L2.2 21.8l4.8-1.3A9.8 9.8 0 1 0 12 2.2Zm0 17.8a8 8 0 0 1-4.1-1.1l-.3-.2-2.8.8.8-2.8-.2-.3A8 8 0 1 1 12 20Zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8.9c-.1.2-.3.2-.5.1a6.5 6.5 0 0 1-3.3-2.9c-.2-.4.3-.4.7-1.2.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.7.3 2.8 2.8 0 0 0-.9 2.1 5 5 0 0 0 1 2.6 11.2 11.2 0 0 0 4.3 3.8c1.6.7 2.2.7 3 .6.5-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1l-.5-.2Z" />
    </svg>
  );
}

/**
 * WhatsApp call-to-action. Until the WhatsApp number is added in Settings it
 * renders a clearly marked, non-clickable placeholder.
 */
export function WhatsAppButton({
  href,
  label = "Chat on WhatsApp",
  variant = "secondary",
  size = "md",
  className,
}: {
  href: string | null;
  label?: string;
  variant?: "secondary" | "inverse" | "ghost";
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  if (!href) {
    return (
      <span
        className={cn(
          buttonClass(variant, size, className),
          "cursor-not-allowed border-dashed opacity-60",
        )}
        title="WhatsApp number to be added in Settings"
      >
        <WhatsAppIcon /> {label}{" "}
        <span className="hidden font-mono text-[0.7em] sm:inline">(number to be added)</span>
      </span>
    );
  }
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      data-magnetic={size === "lg" ? "" : undefined}
      className={buttonClass(variant, size, className)}
    >
      <WhatsAppIcon /> {label}
    </a>
  );
}

/** Small floating WhatsApp button, bottom-right on every public page. */
export function WhatsAppFloat({ href }: { href: string | null }) {
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="fixed right-5 bottom-5 z-40 grid size-14 place-items-center rounded-full bg-[#1f7a4d] text-white shadow-lg shadow-ink/20 transition-transform hover:scale-105"
    >
      <WhatsAppIcon className="size-7" />
    </a>
  );
}
