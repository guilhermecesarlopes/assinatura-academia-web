import type { ReactNode } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import type { NavItem } from '@/components/layout/NavLink';
import { requireGym } from '@/lib/session';

// Menu por papel: a recepção só vê a fila; dono e gestor veem a gestão.
export default async function GymLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ gymId: string }>;
}) {
  const { gymId } = await params;
  const base = `/academia/${gymId}`;
  const { me, gym } = await requireGym(gymId, base);
  const leader = gym.role !== 'receptionist';
  const nav: NavItem[] = [
    { href: base, label: 'Início', exact: true },
    { href: `${base}/recepcao`, label: 'Recepção' },
    ...(leader
      ? [
          { href: `${base}/perfil`, label: 'Perfil' },
          { href: `${base}/capacidade`, label: 'Capacidade' },
          { href: `${base}/equipe`, label: 'Equipe' },
          { href: `${base}/extrato`, label: 'Extrato' },
        ]
      : []),
  ];
  return (
    <AppShell area="Academia" title={gym.name} userName={me.name} nav={nav} layout="top">
      {children}
    </AppShell>
  );
}
