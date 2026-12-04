import { GymPayoutsResponseSchema } from '@assinatura-academia/contracts';
import type { Metadata } from 'next';
import { PayoutStatusBadge } from '@/components/admin/PayoutStatusBadge';
import { PageTitle } from '@/components/layout/AppShell';
import { Alert } from '@/components/ui/Alert';
import { Card } from '@/components/ui/Card';
import { Pagination } from '@/components/ui/Pagination';
import { Table, Td } from '@/components/ui/Table';
import { apiServer } from '@/lib/api/server';
import { formatCents, formatDate, formatIsoDate } from '@/lib/format';
import { requireGymLeader } from '@/lib/session';

export const metadata: Metadata = { title: 'Extrato' };

export default async function Statement({
  params,
  searchParams,
}: {
  params: Promise<{ gymId: string }>;
  searchParams: Promise<{ cursor?: string }>;
}) {
  const { gymId } = await params;
  const { cursor } = await searchParams;
  const base = `/academia/${gymId}/extrato`;
  const { gym } = await requireGymLeader(gymId, base);
  const query = cursor ? `?${new URLSearchParams({ cursor }).toString()}` : '';
  const res = await apiServer(
    `/gyms/${encodeURIComponent(gym.id)}/payouts${query}`,
    GymPayoutsResponseSchema,
  );

  return (
    <>
      <PageTitle description="Cada check-in confirmado gera um valor a receber. No fechamento, a plataforma agrupa e paga na conta cadastrada.">
        Extrato
      </PageTitle>
      {!res.ok ? (
        <Alert tone="error">{res.message}</Alert>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <Card title="A receber no próximo fechamento">
              <p className="text-3xl font-semibold tabular-nums">
                {formatCents(res.data.pending.totalCents)}
              </p>
              <p className="mt-1 text-sm text-slate-600">
                {res.data.pending.checkinCount} check-in(s) confirmado(s) ainda não fechados.
              </p>
            </Card>
          </div>
          <section>
            <h2 className="mb-3 text-base font-semibold">Repasses</h2>
            {res.data.items.length === 0 ? (
              <Alert>Nenhum repasse fechado ainda.</Alert>
            ) : (
              <Table head={['Período', 'Check-ins', 'Valor', 'Status', 'Pago em', 'Comprovante']}>
                {res.data.items.map((p) => (
                  <tr key={p.id}>
                    <Td className="whitespace-nowrap">
                      {formatIsoDate(p.periodStart)} a {formatIsoDate(p.periodEnd)}
                    </Td>
                    <Td className="text-right tabular-nums">{p.checkinCount}</Td>
                    <Td className="text-right tabular-nums">{formatCents(p.totalCents)}</Td>
                    <Td>
                      <PayoutStatusBadge status={p.status} />
                      {p.status === 'failed' && p.failureReason ? (
                        <p className="mt-1 text-xs text-red-700">{p.failureReason}</p>
                      ) : null}
                    </Td>
                    <Td className="whitespace-nowrap text-slate-600">
                      {p.paidAt ? formatDate(p.paidAt) : '—'}
                    </Td>
                    <Td className="text-slate-600">{p.reference ?? '—'}</Td>
                  </tr>
                ))}
              </Table>
            )}
            <Pagination
              firstHref={base}
              hasCursor={Boolean(cursor)}
              nextHref={
                res.data.nextCursor
                  ? `${base}?${new URLSearchParams({ cursor: res.data.nextCursor }).toString()}`
                  : null
              }
            />
          </section>
        </div>
      )}
    </>
  );
}
