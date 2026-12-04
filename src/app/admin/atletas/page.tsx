import type { UserStatus } from '@assinatura-academia/contracts';
import {
  AdminAthletesQuerySchema,
  AdminAthletesResponseSchema,
} from '@assinatura-academia/contracts';
import type { Metadata } from 'next';
import Link from 'next/link';
import { SubscriptionStatusBadge, UserStatusBadge } from '@/components/admin/AthleteBadges';
import { PageTitle } from '@/components/layout/AppShell';
import { Alert } from '@/components/ui/Alert';
import { Pagination } from '@/components/ui/Pagination';
import { Table, Td } from '@/components/ui/Table';
import { Tabs } from '@/components/ui/Tabs';
import { apiServer } from '@/lib/api/server';
import { formatDate } from '@/lib/format';

export const metadata: Metadata = { title: 'Atletas' };

type Tab = Exclude<UserStatus, 'deleted'> | 'all';
const TABS: readonly { key: Tab; label: string }[] = [
  { key: 'all', label: 'Todos' },
  { key: 'active', label: 'Ativos' },
  { key: 'blocked', label: 'Bloqueados' },
];

export default async function AdminAthletes({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; cursor?: string }>;
}) {
  const sp = await searchParams;
  // Cada filtro validado à parte: um inválido é ignorado sem derrubar o outro.
  const q = AdminAthletesQuerySchema.shape.q.safeParse(sp.q?.trim() || undefined);
  const status = AdminAthletesQuerySchema.shape.status.safeParse(sp.status || undefined);
  const active = {
    q: q.success ? q.data : undefined,
    status: status.success ? status.data : undefined,
  };
  const tab: Tab = active.status ?? 'all';

  const href = (params: { q?: string | undefined; status?: Tab; cursor?: string }) => {
    const u = new URLSearchParams();
    if (params.q) u.set('q', params.q);
    if (params.status && params.status !== 'all') u.set('status', params.status);
    if (params.cursor) u.set('cursor', params.cursor);
    return `/admin/atletas${u.size > 0 ? `?${u.toString()}` : ''}`;
  };

  const query = new URLSearchParams();
  if (active.q) query.set('q', active.q);
  if (active.status) query.set('status', active.status);
  if (sp.cursor) query.set('cursor', sp.cursor);
  const res = await apiServer(`/admin/athletes?${query.toString()}`, AdminAthletesResponseSchema);

  return (
    <>
      <PageTitle description="Busque um atleta para ver assinatura, check-ins e pagamentos, ou bloquear o acesso.">
        Atletas
      </PageTitle>

      <form method="get" className="mb-4 flex flex-wrap items-end gap-3">
        {tab !== 'all' ? <input type="hidden" name="status" value={tab} /> : null}
        <div className="space-y-1">
          <label htmlFor="q" className="block text-sm font-medium text-slate-700">
            Nome ou e-mail
          </label>
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={active.q ?? ''}
            minLength={2}
            maxLength={100}
            placeholder="Ex.: maria ou @gmail.com"
            className="w-80 max-w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          Buscar
        </button>
        {active.q ? (
          <Link
            href={href({ status: tab })}
            className="py-2 text-sm text-brand-700 hover:underline"
          >
            Limpar busca
          </Link>
        ) : null}
      </form>

      <Tabs
        label="Filtrar por status"
        current={tab}
        items={TABS.map((t) => ({
          key: t.key,
          label: t.label,
          href: href({ q: active.q, status: t.key }),
        }))}
      />

      {!q.success ? (
        <div className="mb-4">
          <Alert tone="warning">A busca precisa ter de 2 a 100 caracteres; mostrando todos.</Alert>
        </div>
      ) : null}

      {!res.ok ? (
        <Alert tone="error">{res.message}</Alert>
      ) : res.data.items.length === 0 ? (
        <Alert>
          {active.q ? 'Nenhum atleta encontrado para essa busca.' : 'Nenhum atleta aqui.'}
        </Alert>
      ) : (
        <Table head={['Atleta', 'E-mail', 'Assinatura', 'Conta', 'Cadastro']}>
          {res.data.items.map((a) => (
            <tr key={a.id} className="hover:bg-slate-50">
              <Td>
                <Link
                  href={`/admin/atletas/${a.id}`}
                  className="font-medium text-brand-700 hover:underline"
                >
                  {a.name}
                </Link>
              </Td>
              <Td className="text-slate-600">{a.email}</Td>
              <Td>
                {a.subscription ? (
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-slate-700">{a.subscription.planName}</span>
                    <SubscriptionStatusBadge status={a.subscription.status} />
                  </span>
                ) : (
                  <span className="text-slate-400">Sem assinatura</span>
                )}
              </Td>
              <Td>
                <UserStatusBadge status={a.status} />
              </Td>
              <Td className="text-slate-600">{formatDate(a.createdAt)}</Td>
            </tr>
          ))}
        </Table>
      )}

      {res.ok ? (
        <Pagination
          firstHref={href({ q: active.q, status: tab })}
          hasCursor={Boolean(sp.cursor)}
          nextHref={
            res.data.nextCursor
              ? href({ q: active.q, status: tab, cursor: res.data.nextCursor })
              : null
          }
        />
      ) : null}
    </>
  );
}
