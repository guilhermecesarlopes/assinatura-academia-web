import Link from 'next/link';
import type { ReactNode } from 'react';
import { Logo } from '@/components/ui/Logo';

export function AuthCard({
  title,
  children,
  footer,
}: {
  title: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm space-y-6">
        <Link href="/" className="mx-auto flex w-fit items-center gap-2 text-fg hover:text-fg">
          <Logo size={32} />
          <span className="font-display text-sm font-black uppercase">Assinatura Academia</span>
        </Link>
        <div className="rounded-3xl border border-white/10 bg-surface p-6">
          <h1 className="mb-6 font-display text-2xl font-black uppercase">{title}</h1>
          {children}
        </div>
        <p className="text-center text-sm text-fg-muted">{footer}</p>
      </div>
    </main>
  );
}
