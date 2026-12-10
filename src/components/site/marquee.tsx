/** A slowly moving strip of words, e.g. our services. Decorative: the list is repeated. */
export function Marquee({ items }: { items: string[] }) {
  if (items.length === 0) return null;
  const row = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0 items-center">
      {items.map((t) => (
        <li key={t} className="flex items-center">
          <span className="px-6 font-display text-2xl font-semibold whitespace-nowrap md:px-10 md:text-4xl">
            {t}
          </span>
          <span aria-hidden className="flex gap-1">
            <i className="size-2 rounded-full bg-[#00a3e0]" />
            <i className="size-2 rounded-full bg-[#e6007e]" />
            <i className="size-2 rounded-full bg-[#ffd400]" />
            <i className="size-2 rounded-full bg-ink" />
          </span>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="overflow-hidden border-b border-rule py-6 md:py-8">
      <div className="marquee">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
