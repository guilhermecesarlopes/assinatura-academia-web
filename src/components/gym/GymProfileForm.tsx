'use client';

import type { GymProfile, Modality } from '@assinatura-academia/contracts';
import { GymProfileSchema, UpdateGymProfileRequestSchema } from '@assinatura-academia/contracts';
import { useRouter } from 'next/navigation';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { apiClient } from '@/lib/api/client';

type Errors = Partial<Record<'name' | 'phone' | 'checkinRadiusM' | 'modalityIds' | 'form', string>>;

// Telefone digitado com máscara vira só dígitos (com + opcional no começo).
const cleanPhone = (v: string) => v.trim().replace(/(?!^\+)\D/g, '');
const sameSet = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((x) => b.includes(x));

export function GymProfileForm({
  profile,
  modalities,
  canEdit,
}: {
  profile: GymProfile;
  modalities: readonly Modality[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const initialModalities = profile.modalities.map((m) => m.id);
  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone ?? '');
  const [radius, setRadius] = useState(String(profile.checkinRadiusM));
  const [modalityIds, setModalityIds] = useState<readonly string[]>(initialModalities);
  const [errors, setErrors] = useState<Errors>({});
  const [done, setDone] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setDone(null);
    const phoneDigits = cleanPhone(phone);
    const changes = {
      ...(name.trim() !== profile.name ? { name } : {}),
      ...(phoneDigits !== (profile.phone ?? '') ? { phone: phoneDigits } : {}),
      ...(Number(radius) !== profile.checkinRadiusM ? { checkinRadiusM: Number(radius) } : {}),
      ...(!sameSet(modalityIds, initialModalities) ? { modalityIds } : {}),
    };
    if (Object.keys(changes).length === 0) {
      setErrors({});
      setDone('Nada mudou.');
      return;
    }
    const parsed = UpdateGymProfileRequestSchema.safeParse(changes);
    if (!parsed.success) {
      const fields = new Set(parsed.error.issues.map((i) => String(i.path[0])));
      setErrors({
        ...(fields.has('name') ? { name: 'De 2 a 120 caracteres.' } : {}),
        ...(fields.has('phone') ? { phone: 'Telefone com DDD, de 10 a 13 dígitos.' } : {}),
        ...(fields.has('checkinRadiusM') ? { checkinRadiusM: 'Entre 30 e 1000 metros.' } : {}),
        ...(fields.has('modalityIds') ? { modalityIds: 'Escolha de 1 a 20 modalidades.' } : {}),
      });
      return;
    }
    setErrors({});
    setPending(true);
    const res = await apiClient(
      `/gyms/${encodeURIComponent(profile.id)}/profile`,
      GymProfileSchema,
      {
        method: 'PATCH',
        body: parsed.data,
      },
    );
    setPending(false);
    if (!res.ok) {
      setErrors({ form: res.message });
      return;
    }
    setDone('Perfil salvo. O app já mostra as mudanças.');
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <Field
        label="Nome da academia"
        value={name}
        maxLength={120}
        onChange={(e) => setName(e.target.value)}
        error={errors.name}
        disabled={!canEdit}
        hint="É o nome que o atleta vê no app."
        required
      />
      <Field
        label="Telefone"
        inputMode="tel"
        placeholder="(11) 99999-9999"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        error={errors.phone}
        disabled={!canEdit}
      />
      <Field
        label="Raio do check-in (metros)"
        type="number"
        min={30}
        max={1000}
        step={10}
        value={radius}
        onChange={(e) => setRadius(e.target.value)}
        error={errors.checkinRadiusM}
        disabled={!canEdit}
        hint="Distância máxima da academia para o atleta conseguir fazer check-in pelo app."
      />
      <fieldset disabled={!canEdit}>
        <legend className="mb-2 text-sm font-medium text-slate-700">Modalidades</legend>
        <div className="flex flex-wrap gap-2">
          {modalities.map((m) => {
            const checked = modalityIds.includes(m.id);
            return (
              <label
                key={m.id}
                className={`cursor-pointer rounded-full px-3 py-1 text-sm ring-1 ${
                  checked
                    ? 'bg-brand-50 text-brand-700 ring-brand-500'
                    : 'text-slate-700 ring-slate-300 hover:bg-slate-50'
                }`}
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={checked}
                  onChange={() =>
                    setModalityIds((ids) =>
                      checked ? ids.filter((id) => id !== m.id) : [...ids, m.id],
                    )
                  }
                />
                {m.name}
              </label>
            );
          })}
        </div>
        {errors.modalityIds ? (
          <p className="mt-1 text-sm text-red-600">{errors.modalityIds}</p>
        ) : (
          <p className="mt-1 text-xs text-slate-500">O atleta filtra o mapa por modalidade.</p>
        )}
      </fieldset>
      {errors.form ? <Alert tone="error">{errors.form}</Alert> : null}
      {done ? <Alert tone="success">{done}</Alert> : null}
      {canEdit ? (
        <Button type="submit" disabled={pending}>
          {pending ? 'Salvando…' : 'Salvar perfil'}
        </Button>
      ) : null}
    </form>
  );
}
