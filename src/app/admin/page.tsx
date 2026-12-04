import { AdminDashboardSchema, IntegrationStatusSchema } from '@assinatura-academia/contracts';
import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { PageTitle } from '@/components/layout/AppShell';
import { Alert } from '@/components/ui/Alert';
import { Card } from '@/components/ui/Card';
import { apiServer } from '@/lib/api/server';
import { formatCents, formatDateTime } from '@/lib/format';

export const metadata: Metadata = { title: 'Admin' };

function Stat({
  label,
  value,
  detail,
  href,
}: {
  label: string;
  value: ReactNode;
  detail?: ReactNode;
  href?: string;
}) {
  const body = (
    <>
      <p className="text-sm text-slate-600">{label}</p>
      <p className="mt-1 text-3xl font-semibold tabular-nums">{value}</p>
      {detail ? <p className="mt-1 text-xs text-slate-500">{detail}</p> : null}
    </>
  );
  const cls = 'block rounded-xl border border-slate-200 bg-white p-5 shadow-sm';
  return href ? (
    <Link href={href} className={`${cls} transition-colors hover:border-brand-300`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export default async function AdminHome() {
  const [dash, appmax] = await Promise.all([
    apiServer('/admin/dashboard', AdminDashboardSchema),
    apiServer('/admin/integrations/appmax', IntegrationStatusSchema),
  ]);
  return (
    <>
      <PageTitle
        description={
          dash.ok ? `Atualizado em ${formatDateTime(dash.data.generatedAt)}.` : 'Visão geral.'
        }
      >
        Início
      </PageTitle>

      {!dash.ok ? (
        <Alert tone="error">{dash.message}</Alert>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat
              label="Assinantes ativos"
              value={dash.data.subscribers.active}
              detail={
                dash.data.subscribers.pastDue > 0
                  ? `${dash.data.subscribers.pastDue} com pagamento atrasado`
                  : 'Nenhum inadimplente'
              }
            />
            <Stat
              label="Check-ins hoje"
              value={dash.data.checkins.confirmedToday}
              detail={`${dash.data.checkins.confirmedLast30Days} em 30 dias · ${dash.data.checkins.pendingNow} aguardando recepção`}
            />
            <Stat
              label="Receita no mês"
              value={formatCents(dash.data.revenue.monthToDateCents)}
              detail={`${formatCents(dash.data.revenue.last30DaysCents)} nos últimos 30 dias`}
              href="/admin/relatorios"
            />
            <Stat
              label="Repasses a pagar"
              value={formatCents(dash.data.payouts.toPayCents)}
              detail={`${dash.data.payouts.toPayCount} repasse(s) · ${formatCents(dash.data.payouts.accruedCents)} ainda não fechados`}
              href="/admin/repasses"
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card title="Assinantes por categoria">
              <ul className="space-y-2 text-sm">
                {dash.data.subscribers.byCategory.map((c) => (
                  <li key={c.category.id} className="flex justify-between">
                    <span>{c.category.name}</span>
                    <span className="font-medium tabular-nums">{c.active}</span>
                  </li>
                ))}
              </ul>
            </Card>
            <Card title="Atletas">
              <p className="text-3xl font-semibold tabular-nums">{dash.data.athletes.total}</p>
              <p className="mt-1 text-sm text-slate-600">
                {dash.data.athletes.newLast30Days} novos nos últimos 30 dias
              </p>
            </Card>
            <Card title="Academias">
              <p className="text-3xl font-semibold tabular-nums">{dash.data.gyms.approved}</p>
              <p className="mt-1 text-sm text-slate-600">parceiras aprovadas</p>
              {dash.data.gyms.pending > 0 ? (
                <Link
                  href="/admin/academias"
                  className="mt-3 inline-block text-sm font-medium text-brand-700 hover:underline"
                >
                  {dash.data.gyms.pending} cadastro(s) aguardando análise →
                </Link>
              ) : null}
            </Card>
          </div>
        </div>
      )}

      <div className="mt-6">
        <Card title="Pagamentos (Appmax)">
          {!appmax.ok ? (
            <Alert tone="error">{appmax.message}</Alert>
          ) : appmax.data.authenticated ? (
            <Alert tone="success">Conectado ao ambiente {appmax.data.environment}.</Alert>
          ) : (
            <Alert tone="warning">
              Ambiente {appmax.data.environment}: {appmax.data.error ?? 'não autenticado'}.
            </Alert>
          )}
        </Card>
      </div>
    </>
  );
}
