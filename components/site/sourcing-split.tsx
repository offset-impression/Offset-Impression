import Link from "next/link";
import type { Product } from "@/lib/catalogue/types";
import { Missing } from "./missing";

/**
 * Honest split between in-house production and partner-arranged products,
 * driven entirely by each product's "sourcing" setting in the catalogue.
 */
export function SourcingSplit({ products }: { products: Product[] }) {
  const inHouse = products.filter((p) => p.sourcing === "in_house");
  const partner = products.filter((p) => p.sourcing === "partner");
  const unknown = products.filter((p) => p.sourcing === null);

  const columns = [
    { title: "Produced in-house", text: "Made at our own facility.", items: inHouse },
    { title: "Arranged through partners", text: "Produced by external partners. We manage the order for you.", items: partner },
  ];

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {columns.map((col) => (
        <div key={col.title} className="rounded-sm border border-rule bg-card p-7 md:p-9">
          <h3 className="text-title font-semibold">{col.title}</h3>
          <p className="mt-2 text-sm text-graphite">{col.text}</p>
          <ul className="mt-6 divide-y divide-rule border-t border-rule">
            {col.items.map((p) => (
              <li key={p.slug}>
                <Link href={`/products/${p.categorySlug}/${p.slug}`} className="flex justify-between py-3 hover:text-copper">
                  {p.name} <span aria-hidden>→</span>
                </Link>
              </li>
            ))}
            {col.items.length === 0 && (
              <li className="py-3 text-sm"><Missing what="which products belong here" /></li>
            )}
          </ul>
        </div>
      ))}
      {unknown.length > 0 && (
        <p className="text-sm text-graphite md:col-span-2">
          <Missing what={`in-house or partner for: ${unknown.map((p) => p.name).join(", ")}`} />
        </p>
      )}
    </div>
  );
}
