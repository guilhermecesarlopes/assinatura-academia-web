import Link from 'next/link';
import type { ReactNode } from 'react';
import { LogoutButton } from '@/components/auth/LogoutButton';
import type { NavItem } from './NavLink';
import { NavLink } from './NavLink';

// Estrutura dos painéis (admin e academia): menu lateral, topo com usuário e conteúdo.
export function AppShell({
  area,
  title,
  userName,
  nav,
  children,
}: {
  area: string;
  title: string;
  userName: string;
  nav: readonly NavItem[];
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white md:block">
        <div className="border-b border-slate-200 px-5 py-4">
          <Link
            href="/conta"
            className="text-xs font-semibold uppercase tracking-wide text-brand-700"
          >
            {area}
          </Link>
          <p className="truncate font-semibold">{title}</p>
        </div>
        <nav aria-label="Menu" className="space-y-1 p-3">
          {nav.map((item) => (
            <NavLink key={item.href} item={item} />
          ))}
        </nav>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3">
          <details className="md:hidden">
            <summary className="cursor-pointer text-sm font-medium">Menu</summary>
            <nav
              aria-label="Menu"
              className="absolute z-10 mt-2 w-64 space-y-1 rounded-lg border border-slate-200 bg-white p-3 shadow-lg"
            >
              {nav.map((item) => (
                <NavLink key={item.href} item={item} />
              ))}
            </nav>
          </details>
          <span className="hidden text-sm text-slate-500 md:block">{title}</span>
          <div className="flex items-center gap-3">
            <span className="text-sm text-slate-600">{userName}</span>
            <LogoutButton />
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 p-6">{children}</main>
      </div>
    </div>
  );
}

export function PageTitle({
  children,
  description,
}: {
  children: ReactNode;
  description?: string;
}) {
  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">{children}</h1>
      {description ? <p className="mt-1 text-slate-600">{description}</p> : null}
    </div>
  );
}
