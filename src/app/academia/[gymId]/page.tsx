import { PageTitle } from '@/components/layout/AppShell';
import { Card } from '@/components/ui/Card';
import { requireGym } from '@/lib/session';

const ROLE_LABEL = {
  owner: 'dono',
  manager: 'gestor',
  receptionist: 'recepção',
  admin: 'admin da plataforma',
} as const;

export default async function GymHome({ params }: { params: Promise<{ gymId: string }> }) {
  const { gymId } = await params;
  const { gym } = await requireGym(gymId, `/academia/${gymId}`);
  return (
    <>
      <PageTitle description={`Você está como ${ROLE_LABEL[gym.role]}.`}>{gym.name}</PageTitle>
      <Card title="Em construção">
        <p className="text-sm text-slate-600">
          A fila da recepção, a capacidade, a equipe e o extrato chegam nas próximas entregas.
        </p>
      </Card>
    </>
  );
}
