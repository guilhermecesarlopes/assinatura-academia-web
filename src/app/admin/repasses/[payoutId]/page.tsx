import { AdminPayoutDetailSchema } from '@assinatura-academia/contracts';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { PayoutActions } from '@/components/admin/PayoutActions';
import { PayoutStatusBadge } from '@/components/admin/PayoutStatusBadge';
import { PageTitle } from '@/components/layout/AppShell';
import { Alert } from '@/components/ui/Alert';
import { Card } from '@/components/ui/Card';
import { apiServer } from '@/lib/api/server';
import { formatCents, formatDateTime, formatIsoDate } from '@/lib/format';

export const metadata: Metadata = { title: 'Repasse' };

const ACCOUNT_TYPE = { checking: 'Corrente', savings: 'Poupança' } as const;

function Item({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-sm text-slate-900">{children}</dd>
    </div>
  );
}

export default async function AdminPayoutDetail({
  params,
}: {
  params: Promise<{ payoutId: string }>;
}) {
  const { payoutId } = await params;
  const res = await apiServer(
    `/admin/payouts/${encodeURIComponent(payoutId)}`,
    AdminPayoutDetailSchema,
  );
  if (!res.ok && (res.status === 404 || res.status === 400)) notFound();

  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/admin/repasses" className="text-brand-700 hover:underline">
          ← Pagamento às academias
        </Link>
      </p>
      {!res.ok ? (
        <Alert tone="error">{res.message}</Alert>
      ) : (
        <>
          <PageTitle
            description={`Período de ${formatIsoDate(res.data.periodStart)} a ${formatIsoDate(res.data.periodEnd)}`}
          >
            <span className="flex flex-wrap items-center gap-3">
              {res.data.gym.name} <PayoutStatusBadge status={res.data.status} />
            </span>
          </PageTitle>
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <Card title="Repasse">
                <dl className="grid gap-4 sm:grid-cols-2">
                  <Item label="Valor">
                    <span className="text-lg font-semibold">
                      {formatCents(res.data.totalCents)}
                    </span>
                  </Item>
                  <Item label="Check-ins">{res.data.checkinCount}</Item>
                  <Item label="Fechado em">{formatDateTime(res.data.createdAt)}</Item>
                  <Item label="Pago em">
                    {res.data.paidAt ? formatDateTime(res.data.paidAt) : '—'}
                  </Item>
                  {res.data.reference ? (
                    <Item label="Comprovante">{res.data.reference}</Item>
                  ) : null}
                  {res.data.failureReason ? (
                    <Item label="Motivo da falha">{res.data.failureReason}</Item>
                  ) : null}
                </dl>
              </Card>
              <Card title="Conta de destino">
                {res.data.account ? (
                  <dl className="grid gap-4 sm:grid-cols-2">
                    <Item label="Titular">{res.data.account.holderName}</Item>
                    <Item label="CPF/CNPJ do titular">{res.data.account.holderDocument}</Item>
                    <Item label="Banco">{res.data.account.bankCode}</Item>
                    <Item label="Agência">{res.data.account.branch}</Item>
                    <Item label="Conta">
                      {res.data.account.account}-{res.data.account.accountDigit} (
                      {ACCOUNT_TYPE[res.data.account.type]})
                    </Item>
                  </dl>
                ) : (
                  <Alert tone="warning">
                    A academia não tem conta de repasse cadastrada. Peça os dados antes de pagar.
                  </Alert>
                )}
              </Card>
            </div>
            <Card title="Registrar pagamento">
              <PayoutActions payoutId={res.data.id} status={res.data.status} />
            </Card>
          </div>
        </>
      )}
    </>
  );
}
