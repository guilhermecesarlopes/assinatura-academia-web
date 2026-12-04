'use client';

import type {
  OccupancyLevel,
  ReceptionCheckin,
  ReceptionQueueResponse,
} from '@assinatura-academia/contracts';
import {
  CHECKIN_WINDOW_MINUTES,
  CheckinSchema,
  ReceptionQueueResponseSchema,
  RejectCheckinRequestSchema,
} from '@assinatura-academia/contracts';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { apiClient } from '@/lib/api/client';

const POLL_MS = 5_000;
const URGENT_MS = 2 * 60_000;
const DecisionSchema = CheckinSchema.pick({ id: true, status: true });

const OCCUPANCY_LABEL: Record<OccupancyLevel, string> = {
  free: 'tranquila',
  filling: 'enchendo',
  full: 'lotada',
  closed: 'fechada',
};

const remaining = (expiresAt: string, now: number) =>
  Math.max(0, new Date(expiresAt).getTime() - now);

const mmss = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

// Bipe curto gerado no navegador (sem arquivo de áudio). Só toca depois que alguém liga o som,
// porque o navegador bloqueia áudio sem um clique na página.
function beep(ctx: AudioContext) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.frequency.value = 880;
  gain.gain.setValueAtTime(0.2, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.4);
}

export function ReceptionQueue({
  gymId,
  initial,
}: {
  gymId: string;
  initial: ReceptionQueueResponse;
}) {
  const [queue, setQueue] = useState(initial);
  const [now, setNow] = useState(() => Date.now());
  const [offline, setOffline] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set());
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const known = useRef(new Set(initial.items.map((i) => i.id)));
  const base = `/gyms/${encodeURIComponent(gymId)}/checkins`;

  const refresh = useCallback(async () => {
    const res = await apiClient(`${base}/queue`, ReceptionQueueResponseSchema);
    if (!res.ok) {
      setOffline(true);
      return;
    }
    setOffline(false);
    const arrived = res.data.items.filter((i) => !known.current.has(i.id)).map((i) => i.id);
    known.current = new Set(res.data.items.map((i) => i.id));
    if (arrived.length > 0) {
      setFresh(new Set(arrived));
      if (audio.current) beep(audio.current);
    }
    setQueue(res.data);
  }, [base]);

  useEffect(() => {
    const poll = setInterval(() => void refresh(), POLL_MS);
    const clock = setInterval(() => setNow(Date.now()), 1_000);
    return () => {
      clearInterval(poll);
      clearInterval(clock);
    };
  }, [refresh]);

  // Aba em segundo plano: o número de pendentes aparece no título.
  useEffect(() => {
    const count = queue.items.length;
    const title = document.title.replace(/^\(\d+\) /, '');
    document.title = count > 0 ? `(${count}) ${title}` : title;
  }, [queue.items.length]);

  function toggleSound() {
    if (soundOn) {
      void audio.current?.close();
      audio.current = null;
      setSoundOn(false);
      return;
    }
    audio.current = new AudioContext();
    beep(audio.current);
    setSoundOn(true);
  }

  async function decide(item: ReceptionCheckin, decision: 'confirm' | 'reject', reason?: string) {
    setNotice(null);
    const res =
      decision === 'confirm'
        ? await apiClient(`${base}/${item.id}/confirm`, DecisionSchema, { method: 'POST' })
        : await apiClient(`${base}/${item.id}/reject`, DecisionSchema, {
            method: 'POST',
            body: { reason },
          });
    if (res.ok) {
      setNotice({
        tone: 'success',
        text:
          decision === 'confirm'
            ? `Entrada de ${item.athlete.name} confirmada.`
            : `Check-in de ${item.athlete.name} recusado.`,
      });
    } else {
      setNotice({
        tone: 'error',
        text:
          res.status === 409
            ? `O check-in de ${item.athlete.name} já não está pendente (expirou ou foi decidido).`
            : res.message,
      });
    }
    await refresh();
  }

  const visible = queue.items.filter((i) => remaining(i.expiresAt, now) > 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
          <span>
            {visible.length === 0
              ? 'Ninguém aguardando.'
              : `${visible.length} aguardando confirmação.`}
          </span>
          {queue.occupancyNow ? (
            <Badge tone={queue.occupancyNow.level === 'full' ? 'danger' : 'neutral'}>
              Lotação agora: {queue.occupancyNow.used}/{queue.occupancyNow.capacity} (
              {OCCUPANCY_LABEL[queue.occupancyNow.level]})
            </Badge>
          ) : null}
          {offline ? <Badge tone="warning">Sem conexão, tentando de novo…</Badge> : null}
        </div>
        <Button variant="secondary" onClick={toggleSound} aria-pressed={soundOn}>
          {soundOn ? '🔔 Som ligado' : '🔕 Ligar som de aviso'}
        </Button>
      </div>

      {notice ? <Alert tone={notice.tone}>{notice.text}</Alert> : null}

      {visible.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          Quando um atleta fizer check-in pelo app, ele aparece aqui. Atualiza sozinho.
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((item) => (
            <QueueCard
              key={item.id}
              item={item}
              msLeft={remaining(item.expiresAt, now)}
              isNew={fresh.has(item.id)}
              onConfirm={() => decide(item, 'confirm')}
              onReject={(reason) => decide(item, 'reject', reason)}
            />
          ))}
        </ul>
      )}
      <p className="text-xs text-slate-500">
        Cada check-in fica {CHECKIN_WINDOW_MINUTES} minutos esperando a recepção. Depois disso ele
        expira sozinho e a vaga é liberada.
      </p>
    </div>
  );
}

function QueueCard({
  item,
  msLeft,
  isNew,
  onConfirm,
  onReject,
}: {
  item: ReceptionCheckin;
  msLeft: number;
  isNew: boolean;
  onConfirm: () => Promise<void>;
  onReject: (reason: string) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const urgent = msLeft <= URGENT_MS;

  async function run(action: () => Promise<void>) {
    setBusy(true);
    await action();
    setBusy(false);
  }

  function submitReject() {
    const parsed = RejectCheckinRequestSchema.safeParse({ reason });
    if (!parsed.success) {
      setError('Diga o motivo (de 3 a 200 caracteres).');
      return;
    }
    setError(null);
    void run(() => onReject(parsed.data.reason));
  }

  return (
    <li
      className={`rounded-xl border bg-white p-4 shadow-sm ${
        urgent
          ? 'border-red-300 ring-2 ring-red-200'
          : isNew
            ? 'border-brand-300 ring-2 ring-brand-100'
            : 'border-slate-200'
      }`}
    >
      <div className="flex items-start gap-3">
        {item.athlete.photoUrl ? (
          <img src={item.athlete.photoUrl} alt="" className="h-14 w-14 rounded-full object-cover" />
        ) : (
          <div
            aria-hidden="true"
            className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-lg font-semibold text-slate-500"
          >
            {item.athlete.name.slice(0, 1).toUpperCase()}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{item.athlete.name}</p>
          <p className="text-sm text-slate-600">
            Plano {item.category.name} · a {item.distanceM} m
          </p>
        </div>
        <span
          className={`rounded-lg px-2 py-1 font-mono text-sm font-semibold tabular-nums ${
            urgent ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-700'
          }`}
          aria-label={`Tempo restante ${mmss(msLeft)}`}
        >
          {mmss(msLeft)}
        </span>
      </div>

      {rejecting ? (
        <div className="mt-4 space-y-2">
          <label className="block text-sm font-medium text-slate-700" htmlFor={`motivo-${item.id}`}>
            Motivo da recusa
          </label>
          <input
            id={`motivo-${item.id}`}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={200}
            placeholder="Ex.: pessoa diferente da foto"
            className="block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          <div className="flex gap-2">
            <Button variant="danger" disabled={busy} onClick={submitReject} className="flex-1">
              Recusar
            </Button>
            <Button variant="ghost" disabled={busy} onClick={() => setRejecting(false)}>
              Voltar
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex gap-2">
          <Button disabled={busy} onClick={() => void run(onConfirm)} className="flex-1">
            {busy ? 'Confirmando…' : 'Confirmar entrada'}
          </Button>
          <Button variant="secondary" disabled={busy} onClick={() => setRejecting(true)}>
            Recusar
          </Button>
        </div>
      )}
    </li>
  );
}
