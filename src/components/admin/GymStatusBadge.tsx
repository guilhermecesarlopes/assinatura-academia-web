import type { GymStatus } from '@assinatura-academia/contracts';
import type { BadgeTone } from '@/components/ui/Badge';
import { Badge } from '@/components/ui/Badge';
import { GYM_STATUS_LABEL } from '@/lib/format';

const TONE: Record<GymStatus, BadgeTone> = {
  pending: 'warning',
  approved: 'success',
  rejected: 'neutral',
  suspended: 'danger',
};

export function GymStatusBadge({ status }: { status: GymStatus }) {
  return <Badge tone={TONE[status]}>{GYM_STATUS_LABEL[status]}</Badge>;
}
