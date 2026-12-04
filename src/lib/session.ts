import type { GymMemberRole, MeResponse } from '@assinatura-academia/contracts';
import { AdminGymDetailSchema, MeResponseSchema } from '@assinatura-academia/contracts';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { apiServer } from './api/server';

// Sessão no servidor. O papel vem sempre da API (/me), nunca do navegador (ADR 0004 da API).

// Uma chamada a /me por requisição, mesmo com layout e página pedindo.
export const getMe = cache(async (): Promise<MeResponse | null> => {
  const res = await apiServer('/me', MeResponseSchema);
  return res.ok ? res.data : null;
});

// Só caminhos internos: evita usar o login para redirecionar a outro site.
export const safeNext = (next: string | undefined | null): string =>
  next && next.startsWith('/') && !next.startsWith('//') && !next.includes(String.fromCharCode(92))
    ? next
    : '/conta';

export async function requireUser(next: string): Promise<MeResponse> {
  const me = await getMe();
  if (!me) redirect(`/entrar?para=${encodeURIComponent(safeNext(next))}`);
  return me;
}

export async function requireAdmin(next: string): Promise<MeResponse> {
  const me = await requireUser(next);
  if (me.role !== 'admin') redirect('/conta');
  return me;
}

export type GymAccess = { id: string; name: string; role: GymMemberRole | 'admin' };

// Equipe da academia (ou admin, que vê qualquer academia).
export async function requireGym(
  gymId: string,
  next: string,
): Promise<{ me: MeResponse; gym: GymAccess }> {
  const me = await requireUser(next);
  const membership = me.gyms.find((g) => g.id === gymId);
  if (membership) return { me, gym: membership };
  if (me.role === 'admin') {
    const gym = await apiServer(`/admin/gyms/${encodeURIComponent(gymId)}`, AdminGymDetailSchema);
    if (gym.ok) return { me, gym: { id: gym.data.id, name: gym.data.name, role: 'admin' } };
  }
  redirect('/conta');
}

// Gestão da academia (capacidade, equipe, extrato): dono, gestor ou admin. Recepção vai para a fila.
export async function requireGymLeader(
  gymId: string,
  next: string,
): Promise<{ me: MeResponse; gym: GymAccess }> {
  const access = await requireGym(gymId, next);
  if (access.gym.role === 'receptionist')
    redirect(`/academia/${encodeURIComponent(gymId)}/recepcao`);
  return access;
}
