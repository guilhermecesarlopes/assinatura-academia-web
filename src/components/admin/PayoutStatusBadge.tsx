import type { PayoutStatus } from '@assinatura-academia/contracts';
import type { BadgeTone } from '@/components/ui/Badge';
import { Badge } from '@/components/ui/Badge';
import { PAYOUT_STATUS_LABEL } from '@/lib/format';

const TONE: Record<PayoutStatus, BadgeTone> = {
  open: 'warning',
  processing: 'info',
  paid: 'success',
  failed: 'danger',
};

export function PayoutStatusBadge({ status }: { status: PayoutStatus }) {
  return <Badge tone={TONE[status]}>{PAYOUT_STATUS_LABEL[status]}</Badge>;
}
