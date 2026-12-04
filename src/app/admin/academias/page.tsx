import type { GymStatus } from '@assinatura-academia/contracts';
import { AdminGymsResponseSchema, GymStatusSchema } from '@assinatura-academia/contracts';
import type { Metadata } from 'next';
import Link from 'next/link';
import { GymStatusBadge } from '@/components/admin/GymStatusBadge';
import { PageTitle } from '@/components/layout/AppShell';
import { Alert } from '@/components/ui/Alert';
import { Pagination } from '@/components/ui/Pagination';
import { Table, Td } from '@/components/ui/Table';
import { Tabs } from '@/components/ui/Tabs';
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

      <Tabs
        label="Filtrar por status"
        current={tab}
        items={TABS.map((t) => ({
          key: t,
          label: t === 'all' ? 'Todas' : GYM_STATUS_LABEL[t],
          href: tabHref(t),
        }))}
      />

      {!res.ok ? (
        <Alert tone="error">{res.message}</Alert>
      ) : res.data.items.length === 0 ? (
        <Alert>
          {tab === 'pending' ? 'Nenhum cadastro aguardando análise.' : 'Nenhuma academia aqui.'}
        </Alert>
      ) : (
        <Table head={['Academia', 'Cidade', 'Categoria', 'Status', 'Cadastro']}>
          {res.data.items.map((gym) => (
            <tr key={gym.id} className="hover:bg-slate-50">
              <Td>
                <Link
                  href={`/admin/academias/${gym.id}`}
                  className="font-medium text-brand-700 hover:underline"
                >
                  {gym.name}
                </Link>
              </Td>
              <Td className="text-slate-600">
                {gym.city}/{gym.state}
              </Td>
              <Td className="text-slate-600">{gym.category.name}</Td>
              <Td>
                <GymStatusBadge status={gym.status} />
              </Td>
              <Td className="text-slate-600">{formatDate(gym.createdAt)}</Td>
            </tr>
          ))}
        </Table>
      )}

      {res.ok ? (
        <Pagination
          firstHref={tabHref(tab)}
          hasCursor={Boolean(sp.cursor)}
          nextHref={res.data.nextCursor ? nextHref(res.data.nextCursor) : null}
        />
      ) : null}
    </>
  );
}
