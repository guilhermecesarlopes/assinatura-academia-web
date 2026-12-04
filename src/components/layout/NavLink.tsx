'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export type NavItem = {
  href: string;
  label: string;
  soon?: boolean;
  exact?: boolean;
  count?: number;
};

export function NavLink({ item, variant = 'side' }: { item: NavItem; variant?: 'side' | 'pill' }) {
  const pathname = usePathname();
  if (item.soon) {
    return (
      <span className="flex items-center justify-between rounded-2xl px-3 py-3 text-[15px] font-bold text-fg-faint">
        {item.label}
        <span className="rounded-full bg-raised px-2 py-0.5 text-xs">em breve</span>
      </span>
    );
  }
  const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
  if (variant === 'pill') {
    return (
      <Link
        href={item.href}
        aria-current={active ? 'page' : undefined}
        className={`rounded-full px-4 py-2.5 text-[15px] ${
          active
            ? 'bg-raised font-extrabold text-fg hover:text-fg'
            : 'font-bold text-fg-soft hover:bg-raised/60 hover:text-fg'
        }`}
      >
        {item.label}
      </Link>
    );
  }
  return (
    <Link
      href={item.href}
      aria-current={active ? 'page' : undefined}
      className={`flex items-center justify-between rounded-2xl px-3 py-3 text-[15px] ${
        active
          ? 'bg-raised font-extrabold text-fg hover:text-fg'
          : 'font-bold text-fg-soft hover:bg-raised/60 hover:text-fg'
      }`}
    >
      {item.label}
      {item.count ? (
        <span className="inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-brand-600 px-1.5 text-xs font-extrabold text-white">
          {item.count}
        </span>
      ) : null}
    </Link>
  );
}
