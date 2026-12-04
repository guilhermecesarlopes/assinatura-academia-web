import Link from 'next/link';
import type { ReactNode } from 'react';
import { LogoutButton } from '@/components/auth/LogoutButton';
import { Logo } from '@/components/ui/Logo';
import type { NavItem } from './NavLink';
import { NavLink } from './NavLink';

// Estrutura dos painéis (admin e academia) na identidade Pulso: menu lateral escuro com a marca,
// topo com o usuário e o conteúdo.
export function AppShell({
  area,
  title,
  userName,
  nav,
  layout = 'side',
  children,
}: {
  area: string;
  title: string;
  userName: string;
  nav: readonly NavItem[];
  // side: menu lateral (super admin); top: barra superior com o menu em pílulas (academia).
  layout?: 'side' | 'top';
  children: ReactNode;
}) {
  const brand = (
    <Link href="/conta" className="flex items-center gap-2.5 px-2 pb-5 text-fg hover:text-fg">
      <Logo size={30} />
      <span className="min-w-0">
        <span className="block font-display text-[15px] font-black uppercase">{area}</span>
        <span className="block truncate text-sm text-fg-muted">{title}</span>
      </span>
    </Link>
  );
  if (layout === 'top') {
    return (
      <div className="min-h-screen bg-ink">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-6 py-5 md:px-8">
          <Link href="/conta" className="flex items-center gap-3.5 text-fg hover:text-fg">
            <Logo size={36} />
            <span className="flex flex-col">
              <span className="font-display text-lg leading-tight font-black uppercase">
                {area}
              </span>
              <span className="text-sm text-fg-muted">{title}</span>
            </span>
          </Link>
          <nav aria-label="Seções da academia" className="flex flex-wrap gap-1">
            {nav.map((item) => (
              <NavLink key={item.href} item={item} variant="pill" />
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <span className="text-sm text-fg-soft">{userName}</span>
            <LogoutButton />
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1440px] space-y-6 px-6 pt-6 pb-10 md:px-8">
          {children}
        </main>
      </div>
    );
  }
  return (
    <div className="flex min-h-screen bg-ink">
      <aside className="hidden w-[260px] shrink-0 border-r border-white/10 px-4 py-6 md:block">
        {brand}
        <nav aria-label="Menu" className="flex flex-col gap-1.5">
          {nav.map((item) => (
            <NavLink key={item.href} item={item} />
          ))}
        </nav>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-white/10 px-6 py-3 md:px-8">
          <details className="relative md:hidden">
            <summary className="cursor-pointer list-none rounded-full px-4 py-2 text-sm font-bold ring-1 ring-white/20">
              Menu
            </summary>
            <div className="absolute z-10 mt-2 w-72 rounded-3xl border border-white/10 bg-surface p-4 shadow-2xl">
              {brand}
              <nav aria-label="Menu" className="flex flex-col gap-1.5">
                {nav.map((item) => (
                  <NavLink key={item.href} item={item} />
                ))}
              </nav>
            </div>
          </details>
          <span className="hidden text-sm font-bold text-fg-muted md:block">{title}</span>
          <div className="flex items-center gap-3">
            <span className="text-sm text-fg-soft">{userName}</span>
            <LogoutButton />
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-6 px-6 pt-7 pb-10 md:px-8">
          {children}
        </main>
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
    <div className="space-y-1">
      <h1 className="font-display text-[28px] leading-tight font-black uppercase">{children}</h1>
      {description ? <p className="text-[15px] text-fg-muted">{description}</p> : null}
    </div>
  );
}
