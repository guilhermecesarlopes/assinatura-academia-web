import type { AuditLog } from '@assinatura-academia/contracts';
import { AuditLogsQuerySchema, AuditLogsResponseSchema } from '@assinatura-academia/contracts';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageTitle } from '@/components/layout/AppShell';
import { Alert } from '@/components/ui/Alert';
import { Pagination } from '@/components/ui/Pagination';
import { Table, Td } from '@/components/ui/Table';
import { apiServer } from '@/lib/api/server';
import { formatDateTime } from '@/lib/format';

export const metadata: Metadata = { title: 'Auditoria' };

// Rótulos das ações gravadas pela API. Ação desconhecida aparece com o código mesmo.
const ACTION_LABEL: Record<string, string> = {
  'gym.registered': 'Academia cadastrada',
  'gym.profile_updated': 'Perfil da academia alterado',
  'gym.photo_added': 'Foto da academia adicionada',
  'gym.photo_removed': 'Foto da academia removida',
  'gym.approve': 'Academia aprovada',
  'gym.reject': 'Cadastro recusado',
  'gym.suspend': 'Academia suspensa',
  'gym.member_added': 'Membro adicionado à equipe',
  'gym.member_removed': 'Membro removido da equipe',
  'gym.member_role_changed': 'Papel na equipe alterado',
  'payout_rule.created': 'Regra de repasse criada',
  'payout.closed': 'Repasse fechado',
  'payout.paid': 'Repasse pago',
  'payout.failed': 'Falha no repasse',
  'checkin.rejected': 'Check-in rejeitado',
  'subscription.recurrence_failed': 'Falha na cobrança recorrente',
  'user.deleted': 'Conta excluída (LGPD)',
  'user.blocked': 'Atleta bloqueado',
  'category.created': 'Categoria criada',
  'category.updated': 'Categoria alterada',
  'plan.created': 'Plano criado',
  'plan.updated': 'Plano alterado',
  'user.unblocked': 'Atleta desbloqueado',
};

const ENTITY_LABEL: Record<string, string> = {
  gym: 'Academia',
  payout: 'Repasse',
  payout_rule: 'Regra de repasse',
  category: 'Categoria',
  plan: 'Plano',
  checkin: 'Check-in',
  subscription: 'Assinatura',
  user: 'Usuário',
};

const ACTION_FILTERS = [
  { value: 'gym.', label: 'Academias' },
  { value: 'gym.member_', label: 'Equipes' },
  { value: 'payout.', label: 'Repasses' },
  { value: 'payout_rule.', label: 'Regras de repasse' },
  { value: 'checkin.', label: 'Check-ins' },
  { value: 'subscription.', label: 'Assinaturas' },
  { value: 'user.', label: 'Usuários' },
  { value: 'plan.', label: 'Planos' },
  { value: 'category.', label: 'Categorias' },
] as const;

// Link para a tela do registro afetado, quando existe no painel.
function entityHref(log: AuditLog): string | null {
  if (!log.entityId) return null;
  if (log.entity === 'gym') return `/admin/academias/${log.entityId}`;
  if (log.entity === 'payout') return `/admin/repasses/${log.entityId}`;
  if (log.entity === 'plan' || log.entity === 'category') return '/admin/planos';
  if (log.action === 'user.blocked' || log.action === 'user.unblocked')
    return `/admin/atletas/${log.entityId}`;
  return null;
}

// metadata da auditoria só tem ids, status e valores (nunca dado pessoal).
function formatMetadata(metadata: AuditLog['metadata']): string {
  if (!metadata) return '';
  return Object.entries(metadata)
    .map(([k, v]) => `${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`)
    .join(' · ');
}

export default async function AuditLogs({
  searchParams,
}: {
  searchParams: Promise<{ action?: string; entityId?: string; cursor?: string }>;
}) {
  const sp = await searchParams;
  // Cada filtro é validado à parte: um inválido na URL é ignorado sem derrubar os outros.
  const action = AuditLogsQuerySchema.shape.action.safeParse(sp.action || undefined);
  const entityId = AuditLogsQuerySchema.shape.entityId.safeParse(sp.entityId || undefined);
  const invalidFilter = !action.success || !entityId.success;
  const active = {
    action: action.success ? action.data : undefined,
    entityId: entityId.success ? entityId.data : undefined,
  };
  const base = new URLSearchParams();
  if (active.action) base.set('action', active.action);
  if (active.entityId) base.set('entityId', active.entityId);
  const query = new URLSearchParams(base);
  if (sp.cursor) query.set('cursor', sp.cursor);
  const res = await apiServer(`/admin/audit-logs?${query.toString()}`, AuditLogsResponseSchema);
  const firstHref = `/admin/auditoria${base.size > 0 ? `?${base.toString()}` : ''}`;

  return (
    <>
      <PageTitle description="Quem fez o quê e quando nas ações administrativas e financeiras.">
        Auditoria
      </PageTitle>

      <form method="get" className="mb-4 flex flex-wrap items-end gap-3">
        <div className="space-y-1">
          <label htmlFor="action" className="block text-sm font-medium text-slate-700">
            Tipo
          </label>
          <select
            id="action"
            name="action"
            defaultValue={active.action ?? ''}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">Todos</option>
            {ACTION_FILTERS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor="entityId" className="block text-sm font-medium text-slate-700">
            ID do registro
          </label>
          <input
            id="entityId"
            name="entityId"
            defaultValue={active.entityId ?? ''}
            placeholder="opcional"
            className="w-80 max-w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm"
          />
        </div>
        <button
          type="submit"
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          Filtrar
        </button>
        {base.size > 0 ? (
          <Link href="/admin/auditoria" className="py-2 text-sm text-brand-700 hover:underline">
            Limpar
          </Link>
        ) : null}
      </form>

      {invalidFilter ? (
        <div className="mb-4">
          <Alert tone="warning">
            Filtro inválido ignorado (o ID do registro precisa ser um UUID).
          </Alert>
        </div>
      ) : null}

      {!res.ok ? (
        <Alert tone="error">{res.message}</Alert>
      ) : res.data.items.length === 0 ? (
        <Alert>Nenhum registro encontrado.</Alert>
      ) : (
        <Table head={['Quando', 'Ação', 'Registro', 'Quem', 'Detalhes']}>
          {res.data.items.map((log) => {
            const href = entityHref(log);
            const entity = ENTITY_LABEL[log.entity] ?? log.entity;
            return (
              <tr key={log.id} className="align-top">
                <Td className="whitespace-nowrap text-slate-600">
                  {formatDateTime(log.createdAt)}
                </Td>
                <Td className="font-medium">{ACTION_LABEL[log.action] ?? log.action}</Td>
                <Td>
                  {href ? (
                    <Link href={href} className="text-brand-700 hover:underline">
                      {entity}
                    </Link>
                  ) : (
                    entity
                  )}
                </Td>
                <Td className="text-slate-600">{log.actor?.name ?? 'Sistema'}</Td>
                <Td className="max-w-md break-words text-xs text-slate-500">
                  {formatMetadata(log.metadata)}
                </Td>
              </tr>
            );
          })}
        </Table>
      )}
      {res.ok ? (
        <Pagination
          firstHref={firstHref}
          hasCursor={Boolean(sp.cursor)}
          nextHref={
            res.data.nextCursor
              ? `/admin/auditoria?${new URLSearchParams({ ...Object.fromEntries(base), cursor: res.data.nextCursor }).toString()}`
              : null
          }
        />
      ) : null}
    </>
  );
}
