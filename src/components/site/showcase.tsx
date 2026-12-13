import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

/** A product render (public/products) that links to its product page. */
export function ShowcaseTile({
  slug,
  label,
  className,
  sizes = "(min-width: 768px) 33vw, 50vw",
}: {
  slug: string;
  label: string;
  className?: string;
  sizes?: string;
}) {
  return (
    <Link
      href={`/products/${slug}`}
      data-tilt
      className={cn("group relative block overflow-hidden rounded-sm bg-paper-2", className)}
    >
      <Image
        src={`/products/${slug}.webp`}
        alt={label}
        fill
        sizes={sizes}
        className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
      />
      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-4 pt-10 pb-3 text-sm font-medium text-[#f1ece3]">
        {label}
      </span>
    </Link>
  );
}
