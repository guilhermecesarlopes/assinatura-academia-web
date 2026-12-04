import type { PayoutStatus } from '@assinatura-academia/contracts';
import { PayoutStatusSchema, PayoutsResponseSchema } from '@assinatura-academia/contracts';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ClosePayoutsForm } from '@/components/admin/ClosePayoutsForm';
import { PayoutStatusBadge } from '@/components/admin/PayoutStatusBadge';
import { PageTitle } from '@/components/layout/AppShell';
import { Alert } from '@/components/ui/Alert';
import { Card } from '@/components/ui/Card';
import { Pagination } from '@/components/ui/Pagination';
import { Table, Td } from '@/components/ui/Table';
import { Tabs } from '@/components/ui/Tabs';
import { apiServer } from '@/lib/api/server';
import {
  formatCents,
  formatIsoDate,
  PAYOUT_STATUS_LABEL,
  previousIsoDate,
  todayIso,
} from '@/lib/format';

export const metadata: Metadata = { title: 'Pagamento às academias' };

const TABS: readonly (PayoutStatus | 'all')[] = ['open', 'failed', 'processing', 'paid', 'all'];
const tabHref = (tab: PayoutStatus | 'all') =>
  tab === 'open' ? '/admin/repasses' : `/admin/repasses?status=${tab}`;

export default async function AdminPayouts({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; cursor?: string }>;
}) {
  const sp = await searchParams;
  // Sem filtro, abre no que falta pagar.
  const tab: PayoutStatus | 'all' =
    sp.status === 'all' ? 'all' : (PayoutStatusSchema.safeParse(sp.status).data ?? 'open');
  const query = new URLSearchParams();
  if (tab !== 'all') query.set('status', tab);
  if (sp.cursor) query.set('cursor', sp.cursor);
  const res = await apiServer(`/admin/payouts?${query.toString()}`, PayoutsResponseSchema);
  const yesterday = previousIsoDate(todayIso());

  return (
    <>
      <PageTitle description="Feche o período, pague cada academia pela conta cadastrada e registre o comprovante.">
        Pagamento às academias
      </PageTitle>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Tabs
            label="Filtrar por status"
            current={tab}
            items={TABS.map((t) => ({
              key: t,
              label: t === 'all' ? 'Todos' : PAYOUT_STATUS_LABEL[t],
              href: tabHref(t),
            }))}
          />
          {!res.ok ? (
            <Alert tone="error">{res.message}</Alert>
          ) : res.data.items.length === 0 ? (
            <Alert>{tab === 'open' ? 'Nada a pagar agora.' : 'Nenhum repasse aqui.'}</Alert>
          ) : (
            <Table head={['Academia', 'Período', 'Check-ins', 'Valor', 'Status']}>
              {res.data.items.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <Td>
                    <Link
                      href={`/admin/repasses/${p.id}`}
                      className="font-medium text-brand-700 hover:underline"
                    >
                      {p.gym.name}
                    </Link>
                  </Td>
                  <Td className="whitespace-nowrap text-slate-600">
                    {formatIsoDate(p.periodStart)} a {formatIsoDate(p.periodEnd)}
                  </Td>
                  <Td className="text-right tabular-nums">{p.checkinCount}</Td>
                  <Td className="text-right tabular-nums">{formatCents(p.totalCents)}</Td>
                  <Td>
                    <PayoutStatusBadge status={p.status} />
                  </Td>
                </tr>
              ))}
            </Table>
          )}
          {res.ok ? (
            <Pagination
              firstHref={tabHref(tab)}
              hasCursor={Boolean(sp.cursor)}
              nextHref={
                res.data.nextCursor
                  ? `/admin/repasses?${new URLSearchParams({ status: tab, cursor: res.data.nextCursor }).toString()}`
                  : null
              }
            />
          ) : null}
        </div>
        <Card title="Fechar período">
          <ClosePayoutsForm maxDate={yesterday} />
        </Card>
      </div>
    </>
  );
}
