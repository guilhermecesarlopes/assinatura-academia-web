import type {
  BillingInterval,
  CheckinStatus,
  GymStatus,
  PaymentKind,
  PaymentStatus,
  PayoutStatus,
  SubscriptionStatus,
  UserStatus,
} from '@assinatura-academia/contracts';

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

export const PAYOUT_STATUS_LABEL: Record<PayoutStatus, string> = {
  open: 'A pagar',
  processing: 'Em processamento',
  paid: 'Pago',
  failed: 'Falhou',
};

// Dia anterior a uma data AAAA-MM-DD (sem fuso).
export const previousIsoDate = (date: string): string => {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
};

// Primeiro dia do mês de uma data AAAA-MM-DD.
export const monthStartIso = (date: string): string => `${date.slice(0, 8)}01`;

export const USER_STATUS_LABEL: Record<UserStatus, string> = {
  active: 'Ativo',
  blocked: 'Bloqueado',
  deleted: 'Excluído',
};

export const SUBSCRIPTION_STATUS_LABEL: Record<SubscriptionStatus, string> = {
  pending: 'Aguardando pagamento',
  active: 'Ativa',
  past_due: 'Pagamento atrasado',
  canceled: 'Cancelada',
  expired: 'Encerrada',
};

export const CHECKIN_STATUS_LABEL: Record<CheckinStatus, string> = {
  pending: 'Aguardando recepção',
  confirmed: 'Confirmado',
  rejected: 'Recusado',
  expired: 'Expirou',
  canceled: 'Cancelado',
};

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  pending: 'Pendente',
  paid: 'Pago',
  failed: 'Falhou',
  refunded: 'Estornado',
  canceled: 'Cancelado',
};

export const PAYMENT_KIND_LABEL: Record<PaymentKind, string> = {
  subscription_charge: 'Mensalidade',
  checkin_pack: 'Check-in avulso',
};

// O método vem como texto livre do gateway; os conhecidos ganham nome amigável.
const PAYMENT_METHOD_LABEL: Record<string, string> = { pix: 'Pix', credit_card: 'Cartão' };
export const paymentMethodLabel = (method: string): string =>
  PAYMENT_METHOD_LABEL[method] ?? method;

export const BILLING_INTERVAL_LABEL: Record<BillingInterval, string> = {
  monthly: 'Mensal',
  quarterly: 'Trimestral',
  yearly: 'Anual',
};
