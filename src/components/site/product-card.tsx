import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/features/catalogue/types";
import { PhotoPlaceholder } from "@/components/ui/photo-placeholder";

export function ProductCard({
  product,
  priority = false,
}: {
  product: Product;
  priority?: boolean;
}) {
  const image = product.images[0];
  return (
    <Link href={`/products/${product.slug}`} className="group block lift rounded-sm" data-tilt>
      <div className="overflow-hidden rounded-sm">
        {image ? (
          <Image
            src={image.url}
            alt={image.alt}
            width={800}
            height={600}
            priority={priority}
            className="aspect-[4/3] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          />
        ) : (
          <PhotoPlaceholder
            label={`${product.name} — product photo`}
            className="transition-transform duration-500 ease-out group-hover:scale-[1.02]"
          />
        )}
      </div>
      <div className="mt-4 flex items-baseline justify-between gap-4">
        <h3 className="text-lg font-semibold tracking-tight group-hover:text-copper">
          {product.name}
          {product.isSample && (
            <span className="ml-2 align-middle font-mono text-[0.65rem] font-normal tracking-wide text-warn uppercase">
              Sample
            </span>
          )}
        </h3>
        <span
          aria-hidden
          className="text-graphite transition-transform group-hover:translate-x-1 group-hover:text-copper"
        >
          →
        </span>
      </div>
      {product.summary && (
        <p className="mt-1 text-sm leading-relaxed text-graphite">{product.summary}</p>
      )}
    </Link>
  );
}
