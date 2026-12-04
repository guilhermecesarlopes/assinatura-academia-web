import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/session';

export const metadata: Metadata = { title: 'Suas academias' };

const ROLE_LABEL = { owner: 'Dono', manager: 'Gestor', receptionist: 'Recepção' } as const;

// Quem faz parte de uma só academia vai direto para ela; de várias, escolhe.
export default async function AcademiasPage() {
  const me = await requireUser('/academia');
  const [only] = me.gyms;
  if (me.gyms.length === 1 && only) redirect(`/academia/${only.id}`);
  if (me.gyms.length === 0) redirect('/conta');
  return (
    <main className="mx-auto max-w-lg space-y-4 px-6 py-16">
      <h1 className="text-2xl font-semibold">Escolha a academia</h1>
      <ul className="space-y-2">
        {me.gyms.map((g) => (
          <li key={g.id}>
            <Link
              href={`/academia/${g.id}`}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 hover:border-brand-500"
            >
              <span className="font-medium">{g.name}</span>
              <span className="text-sm text-slate-500">{ROLE_LABEL[g.role]}</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
