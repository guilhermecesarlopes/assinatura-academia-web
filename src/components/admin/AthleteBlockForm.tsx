'use client';

import type { UserStatus } from '@assinatura-academia/contracts';
import {
  AdminAthleteDetailSchema,
  BlockAthleteRequestSchema,
} from '@assinatura-academia/contracts';
import { useRouter } from 'next/navigation';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { TextArea } from '@/components/ui/TextArea';
import { apiClient } from '@/lib/api/client';

// Bloqueio com motivo (vai para a auditoria) e desbloqueio. A API confere o status de novo (409).
export function AthleteBlockForm({ userId, status }: { userId: string; status: UserStatus }) {
  const router = useRouter();
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (status === 'deleted') return <Alert>Conta excluída. Nada a fazer.</Alert>;
  const blocking = status === 'active';

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setDone(null);
    let body: { reason: string } | undefined;
    if (blocking) {
      const parsed = BlockAthleteRequestSchema.safeParse({ reason });
      if (!parsed.success) {
        setError('Informe o motivo (de 3 a 300 caracteres).');
        return;
      }
      body = parsed.data;
    }
    setError(null);
    setPending(true);
    const res = await apiClient(
      `/admin/athletes/${encodeURIComponent(userId)}/${blocking ? 'block' : 'unblock'}`,
      AdminAthleteDetailSchema,
      body ? { method: 'POST', body } : { method: 'POST' },
    );
    setPending(false);
    if (!res.ok) {
      setError(
        res.status === 409
          ? 'O status da conta mudou. Recarregue a página e confira.'
          : res.message,
      );
      return;
    }
    setReason('');
    setDone(blocking ? 'Conta bloqueada. O atleta foi desconectado.' : 'Conta desbloqueada.');
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {blocking ? (
        <>
          <p className="text-sm text-slate-600">
            O atleta perde o acesso na hora (é desconectado de todos os aparelhos). A assinatura não
            é cancelada.
          </p>
          <TextArea
            label="Motivo do bloqueio"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={300}
            hint="Fica registrado na auditoria."
            required
          />
        </>
      ) : (
        <p className="text-sm text-slate-600">
          A conta está bloqueada. Ao desbloquear, o atleta volta a entrar normalmente.
        </p>
      )}
      {error ? <Alert tone="error">{error}</Alert> : null}
      {done ? <Alert tone="success">{done}</Alert> : null}
      <Button
        type="submit"
        variant={blocking ? 'danger' : 'primary'}
        disabled={pending}
        className="w-full"
      >
        {pending ? 'Salvando…' : blocking ? 'Bloquear conta' : 'Desbloquear conta'}
      </Button>
    </form>
  );
}
