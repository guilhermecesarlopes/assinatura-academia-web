'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export type NavItem = { href: string; label: string; soon?: boolean; exact?: boolean };

export function NavLink({ item }: { item: NavItem }) {
  const pathname = usePathname();
  if (item.soon) {
    return (
      <span className="flex items-center justify-between rounded-lg px-3 py-2 text-sm text-slate-400">
        {item.label}
        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">em breve</span>
      </span>
    );
  }
  const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
  return (
    <Link
      href={item.href}
      aria-current={active ? 'page' : undefined}
      className={`block rounded-lg px-3 py-2 text-sm font-medium ${
        active ? 'bg-brand-50 text-brand-700' : 'text-slate-700 hover:bg-slate-100'
      }`}
    >
      {item.label}
    </Link>
  );
}
