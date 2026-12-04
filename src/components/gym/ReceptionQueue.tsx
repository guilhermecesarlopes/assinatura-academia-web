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
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

const hm = (at: number | string) =>
  new Date(at).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/Sao_Paulo',
  });

// Selo da categoria: sempre com letra, nunca só cor (identidade Pulso).
const CATEGORY_BG: Record<number, string> = {
  1: 'bg-cat-bronze',
  2: 'bg-cat-prata',
  3: 'bg-cat-ouro',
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
  const [confirmed, setConfirmed] = useState<{ id: string; name: string; at: number }[]>([]);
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
      if (decision === 'confirm')
        setConfirmed((c) =>
          [{ id: item.id, name: item.athlete.name, at: Date.now() }, ...c].slice(0, 8),
        );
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

  const visible = queue.items
    .filter((i) => remaining(i.expiresAt, now) > 0)
    .sort((a, b) => new Date(a.expiresAt).getTime() - new Date(b.expiresAt).getTime());
  const occ = queue.occupancyNow;
  const occPct = occ && occ.capacity > 0 ? Math.min(100, (occ.used / occ.capacity) * 100) : 0;

  return (
    <div className="flex flex-wrap items-start gap-6">
      <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-4">
        <div className="flex flex-wrap items-center justify-end gap-3">
          {offline ? <Badge tone="warning">Sem conexão, tentando de novo…</Badge> : null}
          <Button variant="secondary" onClick={toggleSound} aria-pressed={soundOn}>
            {soundOn ? 'Alarme ligado' : 'Ligar alarme'}
          </Button>
        </div>

        {visible.length > 0 ? (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-4 rounded-[22px] border border-[rgba(255,140,145,0.45)] bg-[rgba(214,31,38,0.62)] px-5 py-4 shadow-[inset_0_1px_0_rgba(255,200,202,0.45),0_12px_40px_rgba(214,31,38,0.35)] backdrop-blur-xl"
          >
            <span className="text-lg font-extrabold">
              {visible.length === 1
                ? '1 atleta aguardando confirmação'
                : `${visible.length} atletas aguardando confirmação`}
            </span>
            <span className="text-sm font-bold">Confira nome e foto antes de confirmar</span>
          </div>
        ) : null}

        {notice ? <Alert tone={notice.tone}>{notice.text}</Alert> : null}

        {visible.length === 0 ? (
          <div className="rounded-[28px] border border-dashed border-white/15 bg-surface p-12 text-center text-[15px] text-fg-muted">
            Ninguém aguardando. Quando um atleta fizer check-in pelo app, ele aparece aqui na hora.
          </div>
        ) : (
          <ul className="flex flex-col gap-4">
            {visible.map((item, i) => (
              <QueueCard
                key={item.id}
                item={item}
                msLeft={remaining(item.expiresAt, now)}
                first={i === 0}
                isNew={fresh.has(item.id)}
                onConfirm={() => decide(item, 'confirm')}
                onReject={(reason) => decide(item, 'reject', reason)}
              />
            ))}
          </ul>
        )}
        <p className="text-sm text-fg-muted">
          Cada check-in fica {CHECKIN_WINDOW_MINUTES} minutos esperando a recepção. Depois disso ele
          expira sozinho, não é descontado do atleta e a vaga é liberada.
        </p>
      </div>

      <aside className="flex flex-[1_1_320px] flex-col gap-4">
        <section className="flex flex-col gap-3.5 rounded-[26px] border border-white/10 bg-surface p-[22px]">
          <h2 className="text-base font-extrabold">
            {occ ? `Ocupação ${hm(occ.slotStart).slice(0, 2)}h` : 'Ocupação agora'}
          </h2>
          {occ ? (
            <>
              <div className="flex items-baseline gap-1.5">
                <span className="font-display text-[44px] leading-none font-black">{occ.used}</span>
                <span className="text-base text-fg-muted">
                  de {occ.capacity} vagas · {OCCUPANCY_LABEL[occ.level]}
                </span>
              </div>
              <div
                className="h-3 overflow-hidden rounded-full bg-raised"
                role="img"
                aria-label={`${Math.round(occPct)}% ocupado`}
              >
                <div
                  className={`h-full rounded-full ${occ.level === 'full' ? 'bg-brand-500' : 'bg-fg'}`}
                  style={{ width: `${occPct}%` }}
                />
              </div>
              {visible.length > 0 ? (
                <span className="text-sm text-fg-muted">
                  Inclui{' '}
                  {visible.length === 1 ? 'o 1 aguardando' : `os ${visible.length} aguardando`}{' '}
                  confirmação.
                </span>
              ) : null}
            </>
          ) : (
            <span className="text-sm text-fg-muted">Sem horário de funcionamento agora.</span>
          )}
        </section>
        <section className="flex flex-col gap-3 rounded-[26px] border border-white/10 bg-surface p-[22px]">
          <h2 className="text-base font-extrabold">Confirmados agora há pouco</h2>
          {confirmed.length === 0 ? (
            <span className="text-sm text-fg-muted">
              As entradas que você confirmar aparecem aqui.
            </span>
          ) : (
            <ul className="flex flex-col gap-2.5">
              {confirmed.map((c) => (
                <li key={c.id} className="flex justify-between gap-3 text-[15px]">
                  <span className="truncate">{c.name}</span>
                  <span className="text-fg-muted">{hm(c.at)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </aside>
    </div>
  );
}

function QueueCard({
  item,
  msLeft,
  first,
  isNew,
  onConfirm,
  onReject,
}: {
  item: ReceptionCheckin;
  msLeft: number;
  first: boolean;
  isNew: boolean;
  onConfirm: () => Promise<void>;
  onReject: (reason: string) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const urgent = msLeft <= URGENT_MS;
  const waitedMs = Date.now() - new Date(item.createdAt).getTime();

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
      className={`flex flex-wrap items-center gap-6 rounded-[28px] bg-surface p-6 ${
        urgent || first || isNew ? 'border-2 border-brand-500' : 'border border-white/10'
      }`}
    >
      {item.athlete.photoUrl ? (
        <img
          src={item.athlete.photoUrl}
          alt={`Foto de ${item.athlete.name}`}
          className="h-[120px] w-[120px] shrink-0 rounded-[28px] object-cover"
        />
      ) : (
        <div
          role="img"
          aria-label="Atleta sem foto"
          className="flex h-[120px] w-[120px] shrink-0 items-center justify-center rounded-[28px] bg-[repeating-linear-gradient(135deg,#2A2A2E_0_10px,#222226_10px_20px)] font-display text-4xl font-black text-fg-muted"
        >
          {item.athlete.name.slice(0, 1).toUpperCase()}
        </div>
      )}

      <div className="flex min-w-0 flex-[1_1_220px] flex-col gap-2">
        <span className="truncate text-[28px] leading-tight font-extrabold">
          {item.athlete.name}
        </span>
        <span className="inline-flex items-center gap-2 text-base text-fg-soft">
          <span
            aria-hidden="true"
            className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-extrabold text-ink ${
              CATEGORY_BG[item.category.rank] ?? 'bg-fg-soft'
            }`}
          >
            {item.category.name.slice(0, 1)}
          </span>
          Plano {item.category.name} · a {item.distanceM} m da academia
        </span>
        {urgent ? (
          <span className="text-[15px] font-extrabold text-link">
            Expira em menos de {Math.max(1, Math.ceil(msLeft / 60_000))}{' '}
            {Math.ceil(msLeft / 60_000) <= 1 ? 'minuto' : 'minutos'}
          </span>
        ) : (
          <span className="text-[15px] text-fg-muted">
            {waitedMs < 60_000 ? 'Chegou agora' : `Chegou às ${hm(item.createdAt)}`}
          </span>
        )}
      </div>

      <div className="flex min-w-[140px] flex-col items-center">
        <span
          className={`font-display text-[56px] leading-none font-black tabular-nums ${
            urgent ? 'text-brand-500' : 'text-fg'
          }`}
          aria-label={`Tempo restante ${mmss(msLeft)}`}
        >
          {mmss(msLeft)}
        </span>
        <span className="text-[13px] text-fg-muted">restantes</span>
      </div>

      {rejecting ? (
        <div className="flex min-w-[240px] flex-col gap-2.5">
          <label className="text-sm font-bold text-fg-soft" htmlFor={`motivo-${item.id}`}>
            Motivo da recusa
          </label>
          <input
            id={`motivo-${item.id}`}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={200}
            placeholder="Ex.: pessoa diferente da foto"
            className="block w-full rounded-xl border border-line bg-raised px-3.5 py-2.5 text-sm"
          />
          {error ? <p className="text-sm text-red-300">{error}</p> : null}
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
        <div className="flex min-w-[200px] flex-col gap-2.5">
          <Button disabled={busy} onClick={() => void run(onConfirm)} className="h-[60px] text-lg">
            {busy ? 'Confirmando…' : 'Confirmar entrada'}
          </Button>
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => setRejecting(true)}
            className="h-12 text-[15px]"
          >
            Recusar
          </Button>
        </div>
      )}
    </li>
  );
}
