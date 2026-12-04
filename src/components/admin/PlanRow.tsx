'use client';

import type { AdminPlan } from '@assinatura-academia/contracts';
import { AdminPlanSchema, UpdatePlanRequestSchema } from '@assinatura-academia/contracts';
import { useRouter } from 'next/navigation';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { apiClient } from '@/lib/api/client';
import { BILLING_INTERVAL_LABEL, formatCents } from '@/lib/format';

// Linha da tabela de planos: renomear e ativar/desativar. Preço não muda (ver contrato).
export function PlanRow({ plan }: { plan: AdminPlan }) {
  const router = useRouter();
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(plan.name);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function save(changes: { name?: string; active?: boolean }) {
    const parsed = UpdatePlanRequestSchema.safeParse(changes);
    if (!parsed.success) {
      setError('O nome precisa ter de 2 a 60 caracteres.');
      return false;
    }
    setError(null);
    setPending(true);
    const res = await apiClient(`/admin/plans/${encodeURIComponent(plan.id)}`, AdminPlanSchema, {
      method: 'PATCH',
      body: parsed.data,
    });
    setPending(false);
    if (!res.ok) {
      setError(res.message);
      return false;
    }
    router.refresh();
    return true;
  }

  async function onRename(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (name.trim() === plan.name) {
      setRenaming(false);
      return;
    }
    if (await save({ name })) setRenaming(false);
  }

  return (
    <tr className={plan.active ? '' : 'text-slate-500'}>
      <td className="px-4 py-3">
        {renaming ? (
          <form onSubmit={onRename} className="flex flex-wrap items-center gap-2" noValidate>
            <input
              aria-label="Nome do plano"
              className="min-w-40 flex-1 rounded-lg border border-slate-300 bg-white px-2 py-1 text-sm"
              value={name}
              maxLength={60}
              onChange={(e) => setName(e.target.value)}
            />
            <Button type="submit" disabled={pending} className="px-3 py-1">
              Salvar
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="px-3 py-1"
              onClick={() => {
                setRenaming(false);
                setName(plan.name);
                setError(null);
              }}
            >
              Cancelar
            </Button>
          </form>
        ) : (
          <span className="font-medium text-slate-900">{plan.name}</span>
        )}
        {error ? (
          <p role="alert" className="mt-1 text-sm text-red-600">
            {error}
          </p>
        ) : null}
      </td>
      <td className="px-4 py-3">{plan.category.name}</td>
      <td className="px-4 py-3">{BILLING_INTERVAL_LABEL[plan.interval]}</td>
      <td className="px-4 py-3 text-right tabular-nums">{formatCents(plan.priceCents)}</td>
      <td className="px-4 py-3 text-right tabular-nums">{plan.liveSubscriptions}</td>
      <td className="px-4 py-3">
        {plan.active ? <Badge tone="success">À venda</Badge> : <Badge>Fora da vitrine</Badge>}
      </td>
      <td className="px-4 py-3 text-right whitespace-nowrap">
        {renaming ? null : (
          <>
            <Button variant="ghost" className="px-2 py-1" onClick={() => setRenaming(true)}>
              Renomear
            </Button>
            <Button
              variant="ghost"
              className="px-2 py-1"
              disabled={pending}
              onClick={() => void save({ active: !plan.active })}
            >
              {plan.active ? 'Desativar' : 'Reativar'}
            </Button>
          </>
        )}
      </td>
    </tr>
  );
}
