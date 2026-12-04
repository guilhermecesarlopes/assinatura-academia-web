import { ReceptionQueueResponseSchema } from '@assinatura-academia/contracts';
import type { Metadata } from 'next';
import { ReceptionQueue } from '@/components/gym/ReceptionQueue';
import { PageTitle } from '@/components/layout/AppShell';
import { Alert } from '@/components/ui/Alert';
import { apiServer } from '@/lib/api/server';
import { requireGym } from '@/lib/session';

export const metadata: Metadata = { title: 'Recepção' };

export default async function Reception({ params }: { params: Promise<{ gymId: string }> }) {
  const { gymId } = await params;
  const { gym } = await requireGym(gymId, `/academia/${gymId}/recepcao`);
  const queue = await apiServer(
    `/gyms/${encodeURIComponent(gym.id)}/checkins/queue`,
    ReceptionQueueResponseSchema,
  );
  return (
    <>
      <PageTitle description="Confira quem chegou e confirme a entrada antes de o tempo acabar.">
        Recepção
      </PageTitle>
      {queue.ok ? (
        <ReceptionQueue gymId={gym.id} initial={queue.data} />
      ) : (
        <Alert tone="error">{queue.message}</Alert>
      )}
    </>
  );
}
