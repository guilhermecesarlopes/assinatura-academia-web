import { GymMembersResponseSchema } from '@assinatura-academia/contracts';
import type { Metadata } from 'next';
import { TeamManager } from '@/components/gym/TeamManager';
import { PageTitle } from '@/components/layout/AppShell';
import { Alert } from '@/components/ui/Alert';
import { apiServer } from '@/lib/api/server';
import { requireGymLeader } from '@/lib/session';

export const metadata: Metadata = { title: 'Equipe' };

export default async function Team({ params }: { params: Promise<{ gymId: string }> }) {
  const { gymId } = await params;
  const { me, gym } = await requireGymLeader(gymId, `/academia/${gymId}/equipe`);
  const res = await apiServer(
    `/gyms/${encodeURIComponent(gym.id)}/members`,
    GymMembersResponseSchema,
  );
  return (
    <>
      <PageTitle description="Quem acessa o painel da academia e o que cada um pode fazer.">
        Equipe
      </PageTitle>
      {res.ok ? (
        <TeamManager gymId={gym.id} myRole={gym.role} myUserId={me.id} initial={res.data.items} />
      ) : (
        <Alert tone="error">{res.message}</Alert>
      )}
    </>
  );
}
