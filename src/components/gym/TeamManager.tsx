'use client';

import type { GymMember, GymMemberRole, GymStaffRole } from '@assinatura-academia/contracts';
import {
  AddGymMemberRequestSchema,
  GymMemberSchema,
  GymMembersResponseSchema,
} from '@assinatura-academia/contracts';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { z } from 'zod';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Field } from '@/components/ui/Field';
import { Select } from '@/components/ui/Select';
import { Table, Td } from '@/components/ui/Table';
import { apiClient } from '@/lib/api/client';
import { formatDate } from '@/lib/format';

const ROLE_LABEL: Record<GymMemberRole, string> = {
  owner: 'Dono',
  manager: 'Gestor',
  receptionist: 'Recepção',
};

const ROLE_HELP: Record<GymStaffRole, string> = {
  manager: 'Gestor: recepção, capacidade, equipe (recepção) e extrato.',
  receptionist: 'Recepção: só a fila de check-ins.',
};

// DELETE responde 204 sem corpo.
const NoContentSchema = z.null();

type MyRole = GymMemberRole | 'admin';

// Mesmas regras da API: dono (e admin) mexe em gestor e recepção; gestor só em recepção.
const assignable = (me: MyRole): readonly GymStaffRole[] =>
  me === 'owner' || me === 'admin'
    ? ['manager', 'receptionist']
    : me === 'manager'
      ? ['receptionist']
      : [];

const canManage = (me: MyRole, target: GymMemberRole) =>
  target !== 'owner' && assignable(me).includes(target);

export function TeamManager({
  gymId,
  myRole,
  myUserId,
  initial,
}: {
  gymId: string;
  myRole: MyRole;
  myUserId: string;
  initial: readonly GymMember[];
}) {
  const [members, setMembers] = useState(initial);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const roles = assignable(myRole);
  const base = `/gyms/${encodeURIComponent(gymId)}/members`;

  async function reload() {
    const res = await apiClient(base, GymMembersResponseSchema);
    if (res.ok) setMembers(res.data.items);
  }

  async function changeRole(m: GymMember, role: GymStaffRole) {
    setNotice(null);
    const res = await apiClient(`${base}/${encodeURIComponent(m.userId)}`, GymMemberSchema, {
      method: 'PATCH',
      body: { role },
    });
    setNotice(
      res.ok
        ? { tone: 'success', text: `${m.name} agora é ${ROLE_LABEL[role].toLowerCase()}.` }
        : { tone: 'error', text: res.message },
    );
    await reload();
  }

  async function remove(m: GymMember) {
    setConfirming(null);
    setNotice(null);
    const res = await apiClient(`${base}/${encodeURIComponent(m.userId)}`, NoContentSchema, {
      method: 'DELETE',
    });
    setNotice(
      res.ok
        ? { tone: 'success', text: `${m.name} saiu da equipe.` }
        : { tone: 'error', text: res.message },
    );
    await reload();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        {notice ? <Alert tone={notice.tone}>{notice.text}</Alert> : null}
        {members.length === 0 ? (
          <Alert>Ninguém na equipe ainda. Adicione gestores e recepcionistas pelo e-mail.</Alert>
        ) : (
          <Table head={['Nome', 'E-mail', 'Papel', 'Desde', '']}>
            {members.map((m) => (
              <tr key={m.userId}>
                <Td className="font-medium">
                  {m.name}
                  {m.userId === myUserId ? <span className="text-slate-500"> (você)</span> : null}
                </Td>
                <Td className="text-slate-600">{m.email}</Td>
                <Td>
                  {canManage(myRole, m.role) && m.userId !== myUserId && roles.length > 1 ? (
                    <select
                      aria-label={`Papel de ${m.name}`}
                      value={m.role}
                      onChange={(e) => {
                        const role = roles.find((r) => r === e.target.value);
                        if (role) void changeRole(m, role);
                      }}
                      className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-sm"
                    >
                      {roles.map((r) => (
                        <option key={r} value={r}>
                          {ROLE_LABEL[r]}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <Badge tone={m.role === 'owner' ? 'info' : 'neutral'}>
                      {ROLE_LABEL[m.role]}
                    </Badge>
                  )}
                </Td>
                <Td className="whitespace-nowrap text-slate-600">{formatDate(m.since)}</Td>
                <Td className="text-right">
                  {canManage(myRole, m.role) && m.userId !== myUserId ? (
                    confirming === m.userId ? (
                      <span className="inline-flex items-center gap-2 whitespace-nowrap">
                        <span className="text-xs text-slate-600">Perde o acesso.</span>
                        <Button variant="danger" onClick={() => void remove(m)}>
                          Confirmar
                        </Button>
                        <Button variant="ghost" onClick={() => setConfirming(null)}>
                          Cancelar
                        </Button>
                      </span>
                    ) : (
                      <Button variant="ghost" onClick={() => setConfirming(m.userId)}>
                        Tirar
                      </Button>
                    )
                  ) : null}
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </div>
      {roles.length > 0 ? (
        <AddMemberForm
          roles={roles}
          onAdd={async (body) => {
            const res = await apiClient(base, GymMemberSchema, { method: 'POST', body });
            if (res.ok) {
              setNotice({ tone: 'success', text: `${res.data.name} entrou na equipe.` });
              await reload();
              return null;
            }
            return res.message;
          }}
        />
      ) : null}
    </div>
  );
}

function AddMemberForm({
  roles,
  onAdd,
}: {
  roles: readonly GymStaffRole[];
  onAdd: (body: { email: string; role: GymStaffRole }) => Promise<string | null>;
}) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<GymStaffRole>(roles.at(-1) ?? 'receptionist');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = AddGymMemberRequestSchema.safeParse({ email, role });
    if (!parsed.success) {
      setError('Informe um e-mail válido.');
      return;
    }
    setError(null);
    setBusy(true);
    const failure = await onAdd(parsed.data);
    setBusy(false);
    if (failure) setError(failure);
    else setEmail('');
  }

  return (
    <Card title="Adicionar pessoa">
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <p className="text-sm text-slate-600">
          A pessoa precisa ter conta na plataforma. Adicione pelo e-mail que ela usa para entrar.
        </p>
        <Field
          label="E-mail"
          type="email"
          autoComplete="off"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={error ?? undefined}
          required
        />
        <Select
          label="Papel"
          value={role}
          onChange={(e) => {
            const next = roles.find((r) => r === e.target.value);
            if (next) setRole(next);
          }}
        >
          {roles.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABEL[r]}
            </option>
          ))}
        </Select>
        <p className="text-xs text-slate-500">{ROLE_HELP[role]}</p>
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? 'Adicionando…' : 'Adicionar'}
        </Button>
      </form>
    </Card>
  );
}
