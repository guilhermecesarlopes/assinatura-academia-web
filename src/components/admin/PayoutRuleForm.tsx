'use client';

import type { Category } from '@assinatura-academia/contracts';
import { CreatePayoutRuleRequestSchema, PayoutRuleSchema } from '@assinatura-academia/contracts';
import { useRouter } from 'next/navigation';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Select } from '@/components/ui/Select';
import { apiClient } from '@/lib/api/client';
import { formatCents, formatIsoDate, parseBrlToCents } from '@/lib/format';

export function PayoutRuleForm({
  categories,
  today,
}: {
  categories: readonly Category[];
  today: string;
}) {
  const router = useRouter();
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? '');
  const [amount, setAmount] = useState('');
  const [effectiveFrom, setEffectiveFrom] = useState(today);
  const [errors, setErrors] = useState<{ amount?: string; date?: string; form?: string }>({});
  const [done, setDone] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setDone(null);
    const cents = parseBrlToCents(amount);
    const parsed = CreatePayoutRuleRequestSchema.safeParse({
      categoryId,
      amountPerCheckinCents: cents,
      effectiveFrom,
    });
    if (cents === null || !parsed.success || effectiveFrom < today) {
      setErrors({
        ...(cents === null || cents > 100_000
          ? { amount: 'Informe um valor entre R$ 0,00 e R$ 1.000,00.' }
          : {}),
        ...(effectiveFrom < today || !/^\d{4}-\d{2}-\d{2}$/.test(effectiveFrom)
          ? { date: 'A vigência começa hoje ou depois.' }
          : {}),
      });
      return;
    }
    setErrors({});
    setPending(true);
    const res = await apiClient('/admin/payout-rules', PayoutRuleSchema, {
      method: 'POST',
      body: parsed.data,
    });
    setPending(false);
    if (!res.ok) {
      setErrors({
        form:
          res.status === 409
            ? 'Já existe uma regra desta categoria com essa data de vigência.'
            : res.message,
      });
      return;
    }
    setAmount('');
    setDone(
      `${res.data.category.name}: ${formatCents(res.data.amountPerCheckinCents)} por check-in a partir de ${formatIsoDate(res.data.effectiveFrom)}.`,
    );
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <Select label="Categoria" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </Select>
      <Field
        label="Valor por check-in (R$)"
        inputMode="decimal"
        placeholder="12,50"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        error={errors.amount}
        required
      />
      <Field
        label="Vale a partir de"
        type="date"
        min={today}
        value={effectiveFrom}
        onChange={(e) => setEffectiveFrom(e.target.value)}
        error={errors.date}
        hint="Check-ins já lançados não mudam de valor."
        required
      />
      {errors.form ? <Alert tone="error">{errors.form}</Alert> : null}
      {done ? <Alert tone="success">Regra criada. {done}</Alert> : null}
      <Button type="submit" disabled={pending || !categoryId} className="w-full">
        {pending ? 'Salvando…' : 'Criar regra'}
      </Button>
    </form>
  );
}
