import type { GymStatus } from '@assinatura-academia/contracts';
import { AdminGymsResponseSchema, GymStatusSchema } from '@assinatura-academia/contracts';
import type { Metadata } from 'next';
import Link from 'next/link';
import { GymStatusBadge } from '@/components/admin/GymStatusBadge';
import { PageTitle } from '@/components/layout/AppShell';
import { Alert } from '@/components/ui/Alert';
import { apiServer } from '@/lib/api/server';
import { formatDate, GYM_STATUS_LABEL } from '@/lib/format';

export const metadata: Metadata = { title: 'Academias' };

const TABS: readonly (GymStatus | 'all')[] = [
  'pending',
  'approved',
  'suspended',
  'rejected',
  'all',
];

const tabHref = (tab: GymStatus | 'all') =>
  tab === 'pending' ? '/admin/academias' : `/admin/academias?status=${tab}`;

export default async function AdminGyms({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; cursor?: string }>;
}) {
  const sp = await searchParams;
  // Sem filtro na URL, abre na fila de análise.
  const tab: GymStatus | 'all' =
    sp.status === 'all' ? 'all' : (GymStatusSchema.safeParse(sp.status).data ?? 'pending');
  const query = new URLSearchParams();
  if (tab !== 'all') query.set('status', tab);
  if (sp.cursor) query.set('cursor', sp.cursor);
  const res = await apiServer(`/admin/gyms?${query.toString()}`, AdminGymsResponseSchema);

  const nextHref = (cursor: string) => {
    const q = new URLSearchParams({ status: tab, cursor });
    return `/admin/academias?${q.toString()}`;
  };

  return (
    <>
      <PageTitle description="Analise cadastros e gerencie as academias parceiras.">
        Academias
      </PageTitle>

      <nav aria-label="Filtrar por status" className="mb-4 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link
            key={t}
            href={tabHref(t)}
            aria-current={t === tab ? 'page' : undefined}
            className={`rounded-full px-3 py-1 text-sm font-medium ${
              t === tab
                ? 'bg-brand-600 text-white'
                : 'bg-white text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50'
            }`}
          >
            {t === 'all' ? 'Todas' : GYM_STATUS_LABEL[t]}
          </Link>
        ))}
      </nav>

      {!res.ok ? (
        <Alert tone="error">{res.message}</Alert>
      ) : res.data.items.length === 0 ? (
        <Alert>
          {tab === 'pending' ? 'Nenhum cadastro aguardando análise.' : 'Nenhuma academia aqui.'}
        </Alert>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-slate-600">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  Academia
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Cidade
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Categoria
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Status
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Cadastro
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {res.data.items.map((gym) => (
                <tr key={gym.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/academias/${gym.id}`}
                      className="font-medium text-brand-700 hover:underline"
                    >
                      {gym.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {gym.city}/{gym.state}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{gym.category.name}</td>
                  <td className="px-4 py-3">
                    <GymStatusBadge status={gym.status} />
                  </td>
                  <td className="px-4 py-3 text-slate-600">{formatDate(gym.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {res.ok && (sp.cursor || res.data.nextCursor) ? (
        <div className="mt-4 flex justify-between text-sm">
          {sp.cursor ? (
            <Link href={tabHref(tab)} className="text-brand-700 hover:underline">
              ← Início da lista
            </Link>
          ) : (
            <span />
          )}
          {res.data.nextCursor ? (
            <Link href={nextHref(res.data.nextCursor)} className="text-brand-700 hover:underline">
              Próxima página →
            </Link>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
