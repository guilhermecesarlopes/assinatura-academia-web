'use client';

import type { Category } from '@assinatura-academia/contracts';
import { CategorySchema, UpdateCategoryRequestSchema } from '@assinatura-academia/contracts';
import { useRouter } from 'next/navigation';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { apiClient } from '@/lib/api/client';
import { formatCents, parseBrlToCents } from '@/lib/format';

const centsToInput = (cents: number) => (cents / 100).toFixed(2).replace('.', ',');
const INPUT = 'w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-sm';

// Linha da tabela de categorias com edição no lugar (nome e preço do avulso; o nível não muda).
export function CategoryRow({ category }: { category: Category }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(category.name);
  const [price, setPrice] = useState(centsToInput(category.singleCheckinPriceCents));
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function cancel() {
    setEditing(false);
    setName(category.name);
    setPrice(centsToInput(category.singleCheckinPriceCents));
    setError(null);
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cents = parseBrlToCents(price);
    const changes = {
      ...(name.trim() !== category.name ? { name } : {}),
      ...(cents !== category.singleCheckinPriceCents ? { singleCheckinPriceCents: cents } : {}),
    };
    if (Object.keys(changes).length === 0) {
      cancel();
      return;
    }
    const parsed = UpdateCategoryRequestSchema.safeParse(changes);
    if (!parsed.success) {
      setError('Nome de 2 a 60 letras e preço entre R$ 1,00 e R$ 10.000,00.');
      return;
    }
    setError(null);
    setPending(true);
    const res = await apiClient(
      `/admin/categories/${encodeURIComponent(category.id)}`,
      CategorySchema,
      { method: 'PATCH', body: parsed.data },
    );
    setPending(false);
    if (!res.ok) {
      setError(res.status === 409 ? 'Já existe categoria com esse nome.' : res.message);
      return;
    }
    setEditing(false);
    router.refresh();
  }

  if (!editing) {
    return (
      <tr>
        <td className="px-4 py-3 font-medium">{category.name}</td>
        <td className="px-4 py-3 text-slate-600">{category.rank}</td>
        <td className="px-4 py-3 text-right tabular-nums">
          {formatCents(category.singleCheckinPriceCents)}
        </td>
        <td className="px-4 py-3 text-right">
          <Button variant="ghost" className="px-2 py-1" onClick={() => setEditing(true)}>
            Editar
          </Button>
        </td>
      </tr>
    );
  }

  return (
    <tr className="bg-slate-50">
      <td colSpan={4} className="px-4 py-3">
        <form onSubmit={onSubmit} className="flex flex-wrap items-end gap-3" noValidate>
          <label className="block min-w-40 flex-1 text-xs font-medium text-slate-600">
            Nome
            <input
              className={INPUT}
              value={name}
              maxLength={60}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label className="block w-36 text-xs font-medium text-slate-600">
            Avulso (R$)
            <input
              className={INPUT}
              inputMode="decimal"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
          </label>
          <Button type="submit" disabled={pending} className="px-3 py-1.5">
            {pending ? 'Salvando…' : 'Salvar'}
          </Button>
          <Button type="button" variant="ghost" className="px-3 py-1.5" onClick={cancel}>
            Cancelar
          </Button>
          {error ? (
            <p role="alert" className="w-full text-sm text-red-600">
              {error}
            </p>
          ) : (
            <p className="w-full text-xs text-slate-500">
              O novo preço vale para as próximas compras de avulso.
            </p>
          )}
        </form>
      </td>
    </tr>
  );
}
