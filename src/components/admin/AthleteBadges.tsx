import type { SubscriptionStatus, UserStatus } from '@assinatura-academia/contracts';
import type { BadgeTone } from '@/components/ui/Badge';
import { Badge } from '@/components/ui/Badge';
import { SUBSCRIPTION_STATUS_LABEL, USER_STATUS_LABEL } from '@/lib/format';

const USER_TONE: Record<UserStatus, BadgeTone> = {
  active: 'success',
  blocked: 'danger',
  deleted: 'neutral',
};

export function UserStatusBadge({ status }: { status: UserStatus }) {
  return <Badge tone={USER_TONE[status]}>{USER_STATUS_LABEL[status]}</Badge>;
}

const SUBSCRIPTION_TONE: Record<SubscriptionStatus, BadgeTone> = {
  pending: 'warning',
  active: 'success',
  past_due: 'danger',
  canceled: 'neutral',
  expired: 'neutral',
};

export function SubscriptionStatusBadge({ status }: { status: SubscriptionStatus }) {
  return <Badge tone={SUBSCRIPTION_TONE[status]}>{SUBSCRIPTION_STATUS_LABEL[status]}</Badge>;
}
