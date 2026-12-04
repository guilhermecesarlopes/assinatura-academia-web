import Link from 'next/link';

export type TabItem = { key: string; label: string; href: string };

// Abas que são links (o filtro fica na URL e a página é renderizada no servidor).
export function Tabs({
  items,
  current,
  label,
}: {
  items: readonly TabItem[];
  current: string;
  label: string;
}) {
  return (
    <nav aria-label={label} className="mb-4 flex flex-wrap gap-2">
      {items.map((t) => (
        <Link
          key={t.key}
          href={t.href}
          aria-current={t.key === current ? 'page' : undefined}
          className={`inline-flex h-10 items-center rounded-full px-4 text-sm ${
            t.key === current
              ? 'bg-fg font-extrabold text-ink hover:text-ink'
              : 'font-bold text-fg ring-1 ring-white/20 hover:bg-raised hover:text-fg'
          }`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
