'use client';

import type { PayoutStatus } from '@assinatura-academia/contracts';
import {
  MarkPayoutFailedRequestSchema,
  MarkPayoutPaidRequestSchema,
  PayoutSchema,
} from '@assinatura-academia/contracts';
import { useRouter } from 'next/navigation';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { TextArea } from '@/components/ui/TextArea';
import { apiClient } from '@/lib/api/client';

type Action = 'paid' | 'failed';

// Ações válidas por status (a API confere de novo e responde 409 se mudou).
const ALLOWED: Record<PayoutStatus, readonly Action[]> = {
  open: ['paid', 'failed'],
  processing: ['paid', 'failed'],
  failed: ['paid'],
  paid: [],
};

export function PayoutActions({ payoutId, status }: { payoutId: string; status: PayoutStatus }) {
  const router = useRouter();
  const allowed = ALLOWED[status];
  const [choice, setChoice] = useState<Action | undefined>(allowed[0]);
  const action = choice && allowed.includes(choice) ? choice : allowed[0];
  const [reference, setReference] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (!action) {
    return <Alert tone="success">{done ?? 'Repasse pago. Nada mais a registrar.'}</Alert>;
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!action) return;
    setDone(null);
    const parsed =
      action === 'paid'
        ? MarkPayoutPaidRequestSchema.safeParse({ reference })
        : MarkPayoutFailedRequestSchema.safeParse({ reason });
    if (!parsed.success) {
      setError(
        action === 'paid'
          ? 'Informe o identificador do comprovante (de 3 a 120 caracteres).'
          : 'Informe o motivo (de 3 a 300 caracteres).',
      );
      return;
    }
    setError(null);
    setPending(true);
    const res = await apiClient(
      `/admin/payouts/${encodeURIComponent(payoutId)}/${action}`,
      PayoutSchema,
      { method: 'POST', body: parsed.data },
    );
    setPending(false);
    if (!res.ok) {
      setError(
        res.status === 409
          ? 'O status do repasse mudou. Recarregue a página e confira.'
          : res.message,
      );
      return;
    }
    setReference('');
    setReason('');
    setDone(action === 'paid' ? 'Pagamento registrado.' : 'Falha registrada.');
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {allowed.length > 1 ? (
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-slate-700">O que aconteceu?</legend>
          <div className="flex gap-2">
            {allowed.map((a) => (
              <label
                key={a}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium ring-1 ${
                  a === action
                    ? 'bg-brand-50 text-brand-700 ring-brand-500'
                    : 'text-slate-700 ring-slate-300 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="action"
                  value={a}
                  checked={a === action}
                  onChange={() => setChoice(a)}
                  className="sr-only"
                />
                {a === 'paid' ? 'Paguei' : 'Deu erro'}
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}
      {action === 'paid' ? (
        <Field
          label="Comprovante"
          placeholder="ID da transferência ou do Pix"
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          maxLength={120}
          hint="A academia vê esse identificador no extrato."
          required
        />
      ) : (
        <TextArea
          label="Motivo da falha"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          maxLength={300}
          hint="Ex.: conta encerrada, dados bancários inválidos."
          required
        />
      )}
      {error ? <Alert tone="error">{error}</Alert> : null}
      {done ? <Alert tone="success">{done}</Alert> : null}
      <Button
        type="submit"
        variant={action === 'paid' ? 'primary' : 'danger'}
        disabled={pending}
        className="w-full"
      >
        {pending ? 'Salvando…' : action === 'paid' ? 'Marcar como pago' : 'Registrar falha'}
      </Button>
    </form>
  );
}
