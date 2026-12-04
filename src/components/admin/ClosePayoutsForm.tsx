'use client';

import {
  ClosePayoutsRequestSchema,
  ClosePayoutsResponseSchema,
} from '@assinatura-academia/contracts';
import { useRouter } from 'next/navigation';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { apiClient } from '@/lib/api/client';
import { formatCents, formatIsoDate } from '@/lib/format';

// Fecha os check-ins confirmados até a data (inclusive) num repasse por academia.
export function ClosePayoutsForm({ maxDate }: { maxDate: string }) {
  const router = useRouter();
  const [periodEnd, setPeriodEnd] = useState(maxDate);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setDone(null);
    const parsed = ClosePayoutsRequestSchema.safeParse({ periodEnd });
    if (!parsed.success || periodEnd > maxDate) {
      setError('Escolha um dia que já terminou (até ontem).');
      return;
    }
    setError(null);
    setPending(true);
    const res = await apiClient('/admin/payouts/close', ClosePayoutsResponseSchema, {
      method: 'POST',
      body: parsed.data,
    });
    setPending(false);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    const total = res.data.items.reduce((sum, p) => sum + p.totalCents, 0);
    setDone(
      res.data.items.length === 0
        ? `Nenhum check-in a fechar até ${formatIsoDate(periodEnd)}.`
        : `${res.data.items.length} repasse(s) criado(s), total de ${formatCents(total)}.`,
    );
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <Field
        label="Fechar check-ins até"
        type="date"
        max={maxDate}
        value={periodEnd}
        onChange={(e) => setPeriodEnd(e.target.value)}
        error={error ?? undefined}
        hint="Gera um repasse por academia com o que ainda não foi fechado. Pode repetir sem duplicar."
        required
      />
      {done ? <Alert tone="success">{done}</Alert> : null}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? 'Fechando…' : 'Fechar período'}
      </Button>
    </form>
  );
}
