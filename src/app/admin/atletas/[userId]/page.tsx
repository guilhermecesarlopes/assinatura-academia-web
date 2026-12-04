import { AdminAthleteDetailSchema } from '@assinatura-academia/contracts';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { AthleteBlockForm } from '@/components/admin/AthleteBlockForm';
import { SubscriptionStatusBadge, UserStatusBadge } from '@/components/admin/AthleteBadges';
import { PageTitle } from '@/components/layout/AppShell';
import { Alert } from '@/components/ui/Alert';
import { Card } from '@/components/ui/Card';
import { Table, Td } from '@/components/ui/Table';
import { apiServer } from '@/lib/api/server';
import {
  CHECKIN_STATUS_LABEL,
  formatCents,
  formatDate,
  formatDateTime,
  PAYMENT_KIND_LABEL,
  PAYMENT_STATUS_LABEL,
  paymentMethodLabel,
} from '@/lib/format';

export const metadata: Metadata = { title: 'Atleta' };

function Item({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-sm text-slate-900">{children}</dd>
    </div>
  );
}

export default async function AdminAthleteDetail({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = await params;
  const res = await apiServer(
    `/admin/athletes/${encodeURIComponent(userId)}`,
    AdminAthleteDetailSchema,
  );
  if (!res.ok && (res.status === 404 || res.status === 400)) notFound();

  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/admin/atletas" className="text-brand-700 hover:underline">
          ← Atletas
        </Link>
      </p>
      {!res.ok ? (
        <Alert tone="error">{res.message}</Alert>
      ) : (
        <>
          <PageTitle
            description={`${res.data.email} · cadastro em ${formatDate(res.data.createdAt)}`}
          >
            <span className="flex flex-wrap items-center gap-3">
              {res.data.name} <UserStatusBadge status={res.data.status} />
            </span>
          </PageTitle>
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <Card title="Assinatura">
                {res.data.subscription ? (
                  <dl className="grid gap-4 sm:grid-cols-2">
                    <Item label="Plano">
                      {res.data.subscription.planName} ({res.data.subscription.category.name})
                    </Item>
                    <Item label="Status">
                      <SubscriptionStatusBadge status={res.data.subscription.status} />
                    </Item>
                    <Item label="Período atual até">
                      {res.data.subscription.currentPeriodEnd
                        ? formatDate(res.data.subscription.currentPeriodEnd)
                        : '—'}
                    </Item>
                    {res.data.subscription.canceledAt ? (
                      <Item label="Cancelada em">
                        {formatDate(res.data.subscription.canceledAt)}
                      </Item>
                    ) : null}
                  </dl>
                ) : (
                  <p className="text-sm text-slate-500">Nunca assinou um plano.</p>
                )}
              </Card>

              <Card title="Check-ins avulsos válidos">
                {res.data.credits.length === 0 ? (
                  <p className="text-sm text-slate-500">Nenhum crédito disponível.</p>
                ) : (
                  <ul className="divide-y divide-slate-100 text-sm">
                    {res.data.credits.map((c) => (
                      <li key={c.id} className="flex justify-between py-2">
                        <span>
                          {c.category.name}: {c.remaining} de {c.total}
                        </span>
                        <span className="text-slate-500">vence em {formatDate(c.expiresAt)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              <section>
                <h2 className="mb-2 text-base font-semibold text-slate-900">Últimos check-ins</h2>
                {res.data.recentCheckins.length === 0 ? (
                  <Alert>Nenhum check-in ainda.</Alert>
                ) : (
                  <Table head={['Quando', 'Academia', 'Origem', 'Status']}>
                    {res.data.recentCheckins.map((c) => (
                      <tr key={c.id}>
                        <Td className="text-slate-600">{formatDateTime(c.createdAt)}</Td>
                        <Td>
                          <Link
                            href={`/admin/academias/${c.gym.id}`}
                            className="text-brand-700 hover:underline"
                          >
                            {c.gym.name}
                          </Link>
                        </Td>
                        <Td className="text-slate-600">
                          {c.source === 'subscription' ? 'Plano' : 'Avulso'}
                        </Td>
                        <Td>{CHECKIN_STATUS_LABEL[c.status]}</Td>
                      </tr>
                    ))}
                  </Table>
                )}
              </section>

              <section>
                <h2 className="mb-2 text-base font-semibold text-slate-900">Últimos pagamentos</h2>
                {res.data.recentPayments.length === 0 ? (
                  <Alert>Nenhum pagamento ainda.</Alert>
                ) : (
                  <Table head={['Data', 'Tipo', 'Forma', 'Valor', 'Status']}>
                    {res.data.recentPayments.map((p) => (
                      <tr key={p.id}>
                        <Td className="text-slate-600">
                          {formatDateTime(p.paidAt ?? p.createdAt)}
                        </Td>
                        <Td>{PAYMENT_KIND_LABEL[p.kind]}</Td>
                        <Td className="text-slate-600">{paymentMethodLabel(p.method)}</Td>
                        <Td>{formatCents(p.amountCents)}</Td>
                        <Td>{PAYMENT_STATUS_LABEL[p.status]}</Td>
                      </tr>
                    ))}
                  </Table>
                )}
              </section>
            </div>

            <div className="space-y-6">
              <Card title={res.data.status === 'blocked' ? 'Desbloquear' : 'Bloquear acesso'}>
                <AthleteBlockForm userId={res.data.id} status={res.data.status} />
              </Card>
              <p className="text-sm">
                <Link
                  href={`/admin/auditoria?entityId=${res.data.id}`}
                  className="text-brand-700 hover:underline"
                >
                  Ver histórico na auditoria →
                </Link>
              </p>
            </div>
          </div>
        </>
      )}
    </>
  );
}
