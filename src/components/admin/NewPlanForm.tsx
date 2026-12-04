'use client';

import type { BillingInterval, Category } from '@assinatura-academia/contracts';
import {
  AdminPlanSchema,
  BillingIntervalSchema,
  CreatePlanRequestSchema,
} from '@assinatura-academia/contracts';
import { useRouter } from 'next/navigation';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Select } from '@/components/ui/Select';
import { apiClient } from '@/lib/api/client';
import { BILLING_INTERVAL_LABEL, formatCents, parseBrlToCents } from '@/lib/format';

export function NewPlanForm({ categories }: { categories: readonly Category[] }) {
  const router = useRouter();
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? '');
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [interval, setBillingInterval] = useState<BillingInterval>('monthly');
  const [errors, setErrors] = useState<{ name?: string; price?: string; form?: string }>({});
  const [done, setDone] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setDone(null);
    const cents = parseBrlToCents(price);
    const parsed = CreatePlanRequestSchema.safeParse({
      categoryId,
      name,
      priceCents: cents,
      interval,
    });
    if (!parsed.success) {
      const fields = new Set(parsed.error.issues.map((i) => i.path[0]));
      setErrors({
        ...(fields.has('name') ? { name: 'De 2 a 60 caracteres.' } : {}),
        ...(fields.has('priceCents') ? { price: 'Entre R$ 1,00 e R$ 10.000,00.' } : {}),
      });
      return;
    }
    setErrors({});
    setPending(true);
    const res = await apiClient('/admin/plans', AdminPlanSchema, {
      method: 'POST',
      body: parsed.data,
    });
    setPending(false);
    if (!res.ok) {
      setErrors({ form: res.message });
      return;
    }
    setName('');
    setPrice('');
    setDone(`${res.data.name} criado: ${formatCents(res.data.priceCents)} e já à venda.`);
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
        label="Nome"
        placeholder="Prata Mensal"
        value={name}
        maxLength={60}
        onChange={(e) => setName(e.target.value)}
        error={errors.name}
        required
      />
      <Field
        label="Preço (R$)"
        inputMode="decimal"
        placeholder="129,90"
        value={price}
        onChange={(e) => setPrice(e.target.value)}
        error={errors.price}
        hint="Não muda depois de criado."
        required
      />
      <Select
        label="Cobrança"
        value={interval}
        onChange={(e) => {
          const v = BillingIntervalSchema.safeParse(e.target.value);
          if (v.success) setBillingInterval(v.data);
        }}
      >
        {BillingIntervalSchema.options.map((i) => (
          <option key={i} value={i}>
            {BILLING_INTERVAL_LABEL[i]}
          </option>
        ))}
      </Select>
      {errors.form ? <Alert tone="error">{errors.form}</Alert> : null}
      {done ? <Alert tone="success">{done}</Alert> : null}
      <Button type="submit" disabled={pending || !categoryId} className="w-full">
        {pending ? 'Salvando…' : 'Criar plano'}
      </Button>
    </form>
  );
}
