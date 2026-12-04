import { GymCapacitySchema } from '@assinatura-academia/contracts';
import type { Metadata } from 'next';
import { CapacityEditor } from '@/components/gym/CapacityEditor';
import { PageTitle } from '@/components/layout/AppShell';
import { Alert } from '@/components/ui/Alert';
import { apiServer } from '@/lib/api/server';
import { requireGymLeader } from '@/lib/session';

export const metadata: Metadata = { title: 'Capacidade' };

export default async function Capacity({ params }: { params: Promise<{ gymId: string }> }) {
  const { gymId } = await params;
  const { gym } = await requireGymLeader(gymId, `/academia/${gymId}/capacidade`);
  const res = await apiServer(`/gyms/${encodeURIComponent(gym.id)}/capacity`, GymCapacitySchema);
  return (
    <>
      <PageTitle description="Quantas pessoas da plataforma a academia recebe por hora. Lotou, o app avisa e não deixa fazer check-in.">
        Capacidade
      </PageTitle>
      {res.ok ? (
        <CapacityEditor gymId={gym.id} initial={res.data} canEdit={gym.role !== 'receptionist'} />
      ) : (
        <Alert tone="error">{res.message}</Alert>
      )}
    </>
  );
}
