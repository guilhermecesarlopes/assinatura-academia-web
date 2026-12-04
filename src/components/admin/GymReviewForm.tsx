'use client';

import type { Category, GymReviewDecision, GymStatus } from '@assinatura-academia/contracts';
import { AdminGymDetailSchema, GymReviewDecisionSchema } from '@assinatura-academia/contracts';
import { useRouter } from 'next/navigation';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { TextArea } from '@/components/ui/TextArea';
import { apiClient } from '@/lib/api/client';

type Decision = GymReviewDecision['decision'];

// Decisões válidas por status (as mesmas que a API aceita; ela confere de novo).
const ALLOWED: Record<GymStatus, readonly Decision[]> = {
  pending: ['approve', 'reject'],
  approved: ['suspend'],
  suspended: ['approve'],
  rejected: ['approve'],
};

const LABEL: Record<Decision, string> = {
  approve: 'Aprovar',
  reject: 'Recusar',
  suspend: 'Suspender',
};

const DONE: Record<Decision, string> = {
  approve: 'Academia aprovada.',
  reject: 'Cadastro recusado.',
  suspend: 'Academia suspensa.',
};

export function GymReviewForm({
  gymId,
  status,
  currentCategoryId,
  categories,
}: {
  gymId: string;
  status: GymStatus;
  currentCategoryId: string;
  categories: readonly Category[];
}) {
  const router = useRouter();
  const allowed = ALLOWED[status];
  const [choice, setDecision] = useState<Decision | undefined>(allowed[0]);
  // Depois de decidir, o status muda e a escolha anterior pode não valer mais.
  const decision = choice && allowed.includes(choice) ? choice : allowed[0];
  const [categoryId, setCategoryId] = useState(currentCategoryId);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (!decision) return <Alert>Nenhuma decisão disponível para este status.</Alert>;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!decision) return;
    setError(null);
    setDone(null);
    const parsed = GymReviewDecisionSchema.safeParse(
      decision === 'approve' ? { decision, categoryId } : { decision, reason },
    );
    if (!parsed.success) {
      setError('Informe o motivo (de 3 a 300 caracteres).');
      return;
    }
    setPending(true);
    const res = await apiClient(
      `/admin/gyms/${encodeURIComponent(gymId)}/review`,
      AdminGymDetailSchema,
      { method: 'POST', body: parsed.data },
    );
    setPending(false);
    if (!res.ok) {
      setError(
        res.status === 409
          ? 'O status da academia mudou. Recarregue a página e confira antes de decidir.'
          : res.message,
      );
      return;
    }
    setReason('');
    setDone(DONE[decision]);
    // Recarrega os dados do servidor; o formulário passa a mostrar as decisões do novo status.
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {allowed.length > 1 ? (
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-slate-700">Decisão</legend>
          <div className="flex gap-2">
            {allowed.map((d) => (
              <label
                key={d}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium ring-1 ${
                  d === decision
                    ? 'bg-brand-50 text-brand-700 ring-brand-500'
                    : 'text-slate-700 ring-slate-300 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="decision"
                  value={d}
                  checked={d === decision}
                  onChange={() => setDecision(d)}
                  className="sr-only"
                />
                {LABEL[d]}
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}

      {decision === 'approve' ? (
        <Select
          label="Categoria final"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
        >
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      ) : (
        <TextArea
          label="Motivo"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          maxLength={300}
          required
          hint="Fica registrado na auditoria."
        />
      )}

      {error ? <Alert tone="error">{error}</Alert> : null}
      {done ? <Alert tone="success">{done}</Alert> : null}

      <Button
        type="submit"
        variant={decision === 'approve' ? 'primary' : 'danger'}
        disabled={pending}
        className="w-full"
      >
        {pending ? 'Enviando…' : LABEL[decision]}
      </Button>
    </form>
  );
}
