'use client';

import type { CapacityRule, GymCapacity } from '@assinatura-academia/contracts';
import {
  CapacityDayRequestSchema,
  DefaultCapacityRequestSchema,
  GymCapacitySchema,
} from '@assinatura-academia/contracts';
import { useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Field } from '@/components/ui/Field';
import { apiClient } from '@/lib/api/client';

const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'] as const;
// Segunda primeiro, como a academia pensa a semana.
const ORDER = [1, 2, 3, 4, 5, 6, 0] as const;

// No formulário os números ficam como texto até salvar.
type DraftRule = { startTime: string; endTime: string; capacity: string };
type Notice = { tone: 'success' | 'error'; text: string } | null;

const toDraft = (rules: readonly CapacityRule[]): DraftRule[] =>
  rules.map((r) => ({ ...r, capacity: String(r.capacity) }));

const inputClass =
  'block w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm disabled:bg-slate-50';

export function CapacityEditor({
  gymId,
  initial,
  canEdit,
}: {
  gymId: string;
  initial: GymCapacity;
  canEdit: boolean;
}) {
  const [data, setData] = useState(initial);
  const [savedDay, setSavedDay] = useState<number | null>(null);
  const base = `/gyms/${encodeURIComponent(gymId)}/capacity`;

  return (
    <div className="space-y-6">
      {!canEdit ? (
        <Alert>Só o dono e o gestor alteram a capacidade. Você pode consultar.</Alert>
      ) : null}
      <DefaultForm
        key={data.defaultHourlyCapacity}
        value={data.defaultHourlyCapacity}
        canEdit={canEdit}
        onSave={async (defaultHourlyCapacity) => {
          const res = await apiClient(`${base}/default`, GymCapacitySchema, {
            method: 'PUT',
            body: { defaultHourlyCapacity },
          });
          if (res.ok) setData(res.data);
          return res.ok ? null : res.message;
        }}
      />
      <Card title="Faixas por dia da semana">
        <p className="mb-4 text-sm text-slate-600">
          Horário sem faixa usa a capacidade padrão. Faixa com capacidade 0 fecha o horário para a
          plataforma. Horários no fuso da academia ({data.timezone}).
        </p>
        {savedDay !== null ? (
          <div className="mb-4">
            <Alert tone="success">{WEEKDAYS[savedDay]} salva.</Alert>
          </div>
        ) : null}
        <div className="space-y-4">
          {ORDER.map((weekday) => {
            const day = data.days.find((d) => d.weekday === weekday);
            return (
              <DayEditor
                key={`${weekday}-${JSON.stringify(day?.rules ?? [])}`}
                weekday={weekday}
                rules={day?.rules ?? []}
                defaultCapacity={data.defaultHourlyCapacity}
                canEdit={canEdit}
                onSave={async (rules) => {
                  const parsed = CapacityDayRequestSchema.safeParse({ weekday, rules });
                  if (!parsed.success) {
                    return parsed.error.issues[0]?.message ?? 'Confira as faixas.';
                  }
                  setSavedDay(null);
                  const res = await apiClient(`${base}/day`, GymCapacitySchema, {
                    method: 'PUT',
                    body: parsed.data,
                  });
                  if (res.ok) {
                    setData(res.data);
                    setSavedDay(weekday);
                  }
                  return res.ok ? null : res.message;
                }}
              />
            );
          })}
        </div>
      </Card>
    </div>
  );
}

function DefaultForm({
  value,
  canEdit,
  onSave,
}: {
  value: number;
  canEdit: boolean;
  onSave: (v: number) => Promise<string | null>;
}) {
  const [draft, setDraft] = useState(String(value));
  const [notice, setNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    const parsed = DefaultCapacityRequestSchema.safeParse({ defaultHourlyCapacity: Number(draft) });
    if (!parsed.success || draft.trim() === '') {
      setNotice({ tone: 'error', text: 'Use um número inteiro de 1 a 500.' });
      return;
    }
    setBusy(true);
    const error = await onSave(parsed.data.defaultHourlyCapacity);
    setBusy(false);
    setNotice(
      error
        ? { tone: 'error', text: error }
        : { tone: 'success', text: 'Capacidade padrão salva.' },
    );
  }

  return (
    <Card title="Capacidade padrão">
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-40">
          <Field
            label="Pessoas por hora"
            type="number"
            min={1}
            max={500}
            inputMode="numeric"
            value={draft}
            disabled={!canEdit}
            onChange={(e) => setDraft(e.target.value)}
          />
        </div>
        {canEdit ? (
          <Button onClick={() => void save()} disabled={busy}>
            {busy ? 'Salvando…' : 'Salvar'}
          </Button>
        ) : null}
      </div>
      {notice ? (
        <div className="mt-3">
          <Alert tone={notice.tone}>{notice.text}</Alert>
        </div>
      ) : null}
    </Card>
  );
}

function DayEditor({
  weekday,
  rules,
  defaultCapacity,
  canEdit,
  onSave,
}: {
  weekday: number;
  rules: readonly CapacityRule[];
  defaultCapacity: number;
  canEdit: boolean;
  onSave: (
    rules: { startTime: string; endTime: string; capacity: number }[],
  ) => Promise<string | null>;
}) {
  const [draft, setDraft] = useState<DraftRule[]>(() => toDraft(rules));
  const [notice, setNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(draft) !== JSON.stringify(toDraft(rules));

  const update = (i: number, patch: Partial<DraftRule>) =>
    setDraft((d) => d.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  async function save() {
    if (draft.some((r) => !/^\d+$/.test(r.capacity.trim()))) {
      setNotice({ tone: 'error', text: 'Capacidade deve ser um número inteiro (0 fecha).' });
      return;
    }
    setBusy(true);
    const error = await onSave(
      draft.map((r) => ({
        startTime: r.startTime,
        endTime: r.endTime,
        capacity: Number(r.capacity),
      })),
    );
    setBusy(false);
    // Em sucesso o componente é recriado com as regras salvas; o aviso só aparece em erro.
    setNotice(error ? { tone: 'error', text: error } : null);
  }

  return (
    <section className="rounded-lg border border-slate-200 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-medium">{WEEKDAYS[weekday]}</h3>
        {draft.length === 0 ? (
          <span className="text-sm text-slate-500">
            Dia todo com o padrão ({defaultCapacity}/hora)
          </span>
        ) : null}
      </div>
      {draft.length > 0 ? (
        <div className="space-y-2">
          <div className="grid grid-cols-[1fr_1fr_1fr_auto] gap-2 text-xs font-medium text-slate-500">
            <span>Início</span>
            <span>Fim</span>
            <span>Pessoas/hora</span>
            <span className="w-16" />
          </div>
          {draft.map((r, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_1fr_auto] items-center gap-2">
              <input
                type="time"
                step={3600}
                aria-label={`Início da faixa ${i + 1}`}
                className={inputClass}
                value={r.startTime}
                disabled={!canEdit}
                onChange={(e) => update(i, { startTime: e.target.value })}
              />
              <input
                type="time"
                step={3600}
                aria-label={`Fim da faixa ${i + 1}`}
                className={inputClass}
                value={r.endTime}
                disabled={!canEdit}
                onChange={(e) => update(i, { endTime: e.target.value })}
              />
              <input
                type="number"
                min={0}
                max={500}
                inputMode="numeric"
                aria-label={`Capacidade da faixa ${i + 1}`}
                className={inputClass}
                value={r.capacity}
                disabled={!canEdit}
                onChange={(e) => update(i, { capacity: e.target.value })}
              />
              {canEdit ? (
                <Button
                  variant="ghost"
                  className="w-16"
                  onClick={() => setDraft((d) => d.filter((_, j) => j !== i))}
                >
                  Tirar
                </Button>
              ) : (
                <span className="w-16" />
              )}
            </div>
          ))}
        </div>
      ) : null}
      {canEdit ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={() =>
              setDraft((d) => [
                ...d,
                {
                  startTime: d.at(-1)?.endTime ?? '06:00',
                  endTime: '22:00',
                  capacity: String(defaultCapacity),
                },
              ])
            }
          >
            + Faixa
          </Button>
          {dirty ? (
            <>
              <Button onClick={() => void save()} disabled={busy}>
                {busy ? 'Salvando…' : 'Salvar dia'}
              </Button>
              <Button variant="ghost" onClick={() => setDraft(toDraft(rules))} disabled={busy}>
                Desfazer
              </Button>
            </>
          ) : null}
        </div>
      ) : null}
      {notice ? (
        <div className="mt-3">
          <Alert tone={notice.tone}>{notice.text}</Alert>
        </div>
      ) : null}
    </section>
  );
}
