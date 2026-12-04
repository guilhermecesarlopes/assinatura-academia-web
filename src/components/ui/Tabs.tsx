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
          className={`rounded-full px-3 py-1 text-sm font-medium ${
            t.key === current
              ? 'bg-brand-600 text-white'
              : 'bg-white text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50'
          }`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
