'use client';

import { CategorySchema, CreateCategoryRequestSchema } from '@assinatura-academia/contracts';
import { useRouter } from 'next/navigation';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { apiClient } from '@/lib/api/client';
import { parseBrlToCents } from '@/lib/format';

// Nova categoria entra no topo da escada (nível seguinte ao maior que existe).
export function NewCategoryForm({ nextRank }: { nextRank: number }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [errors, setErrors] = useState<{ name?: string; price?: string; form?: string }>({});
  const [done, setDone] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setDone(null);
    const parsed = CreateCategoryRequestSchema.safeParse({
      name,
      rank: nextRank,
      singleCheckinPriceCents: parseBrlToCents(price),
    });
    if (!parsed.success) {
      const fields = new Set(parsed.error.issues.map((i) => i.path[0]));
      setErrors({
        ...(fields.has('name') ? { name: 'De 2 a 60 caracteres.' } : {}),
        ...(fields.has('singleCheckinPriceCents')
          ? { price: 'Entre R$ 1,00 e R$ 10.000,00.' }
          : {}),
        ...(fields.has('rank') ? { form: 'Limite de categorias atingido.' } : {}),
      });
      return;
    }
    setErrors({});
    setPending(true);
    const res = await apiClient('/admin/categories', CategorySchema, {
      method: 'POST',
      body: parsed.data,
    });
    setPending(false);
    if (!res.ok) {
      setErrors({
        form: res.status === 409 ? 'Já existe categoria com esse nome.' : res.message,
      });
      return;
    }
    setName('');
    setPrice('');
    setDone(
      `${res.data.name} criada (nível ${res.data.rank}). Crie a regra de repasse e os planos dela.`,
    );
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <p className="text-sm text-slate-600">
        Entra como nível {nextRank}, acima das atuais: quem assinar um plano dela acessa todas as
        categorias abaixo.
      </p>
      <Field
        label="Nome"
        placeholder="Diamante"
        value={name}
        maxLength={60}
        onChange={(e) => setName(e.target.value)}
        error={errors.name}
        required
      />
      <Field
        label="Check-in avulso (R$)"
        inputMode="decimal"
        placeholder="60,00"
        value={price}
        onChange={(e) => setPrice(e.target.value)}
        error={errors.price}
        required
      />
      {errors.form ? <Alert tone="error">{errors.form}</Alert> : null}
      {done ? <Alert tone="success">{done}</Alert> : null}
      <Button type="submit" variant="secondary" disabled={pending} className="w-full">
        {pending ? 'Salvando…' : 'Criar categoria'}
      </Button>
    </form>
  );
}
