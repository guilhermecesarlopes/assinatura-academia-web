import type { ReactNode } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import type { NavItem } from '@/components/layout/NavLink';
import { requireAdmin } from '@/lib/session';

const NAV: readonly NavItem[] = [
  { href: '/admin', label: 'Início', exact: true },
  { href: '/admin/academias', label: 'Academias' },
  { href: '/admin/atletas', label: 'Atletas' },
  { href: '/admin/planos', label: 'Planos e preços' },
  { href: '/admin/regras-de-repasse', label: 'Regras de repasse' },
  { href: '/admin/repasses', label: 'Pagamento às academias' },
  { href: '/admin/relatorios', label: 'Relatórios' },
  { href: '/admin/auditoria', label: 'Auditoria' },
];

// Todo o /admin exige papel admin (checado na API via /me a cada requisição).
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const me = await requireAdmin('/admin');
  return (
    <AppShell area="Super Admin" title="Plataforma" userName={me.name} nav={NAV}>
      {children}
    </AppShell>
  );
}
