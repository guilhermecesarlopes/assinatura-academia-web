import type { GymStatus } from '@assinatura-academia/contracts';

// Formatação para exibição em pt-BR. Datas sempre no fuso de São Paulo.
const TZ = 'America/Sao_Paulo';

const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const formatCents = (cents: number): string => BRL.format(cents / 100);

const DATE = new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, dateStyle: 'short' });
const DATE_TIME = new Intl.DateTimeFormat('pt-BR', {
  timeZone: TZ,
  dateStyle: 'short',
  timeStyle: 'short',
});
export const formatDate = (iso: string): string => DATE.format(new Date(iso));
export const formatDateTime = (iso: string): string => DATE_TIME.format(new Date(iso));

// Data ISO pura (AAAA-MM-DD), sem fuso: só reordena para DD/MM/AAAA.
export const formatIsoDate = (date: string): string => date.split('-').reverse().join('/');

// Hoje em São Paulo, no formato AAAA-MM-DD.
export const todayIso = (): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date());

export const GYM_STATUS_LABEL: Record<GymStatus, string> = {
  pending: 'Em análise',
  approved: 'Aprovada',
  rejected: 'Recusada',
  suspended: 'Suspensa',
};

// "12,50" ou "12.50" ou "R$ 12,50" -> 1250. null se não for valor válido.
export function parseBrlToCents(input: string): number | null {
  const clean = input.replace(/R\$|\s/g, '');
  const normalized = clean.includes(',') ? clean.replace(/\./g, '').replace(',', '.') : clean;
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  return Math.round(Number(normalized) * 100);
}
