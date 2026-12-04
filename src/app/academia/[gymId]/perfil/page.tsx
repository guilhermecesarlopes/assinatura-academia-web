import { GymProfileSchema, ModalitiesResponseSchema } from '@assinatura-academia/contracts';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { GymPhotosManager } from '@/components/gym/GymPhotosManager';
import { GymProfileForm } from '@/components/gym/GymProfileForm';
import { PageTitle } from '@/components/layout/AppShell';
import { Alert } from '@/components/ui/Alert';
import { Card } from '@/components/ui/Card';
import { apiServer } from '@/lib/api/server';
import { GYM_STATUS_LABEL } from '@/lib/format';
import { requireGymLeader } from '@/lib/session';

export const metadata: Metadata = { title: 'Perfil da academia' };

function Item({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-sm text-slate-900">{children}</dd>
    </div>
  );
}

const formatCep = (cep: string) => (cep.length === 8 ? `${cep.slice(0, 5)}-${cep.slice(5)}` : cep);

export default async function GymProfilePage({ params }: { params: Promise<{ gymId: string }> }) {
  const { gymId } = await params;
  const { gym } = await requireGymLeader(gymId, `/academia/${gymId}/perfil`);
  const [profile, modalities] = await Promise.all([
    apiServer(`/gyms/${encodeURIComponent(gym.id)}/profile`, GymProfileSchema),
    apiServer('/modalities', ModalitiesResponseSchema),
  ]);

  return (
    <>
      <PageTitle description="Como a academia aparece para o atleta no app.">
        Perfil da academia
      </PageTitle>
      {!profile.ok ? (
        <Alert tone="error">{profile.message}</Alert>
      ) : !modalities.ok ? (
        <Alert tone="error">{modalities.message}</Alert>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <Card title="Dados">
              <GymProfileForm
                profile={profile.data}
                modalities={modalities.data.items}
                canEdit={gym.role !== 'receptionist'}
              />
            </Card>
            <Card title="Fotos">
              <GymPhotosManager gymId={profile.data.id} photos={profile.data.photos} />
            </Card>
          </div>
          <Card title="Na plataforma">
            <dl className="space-y-4">
              <Item label="Situação">{GYM_STATUS_LABEL[profile.data.status]}</Item>
              <Item label="Categoria">{profile.data.category.name}</Item>
              <Item label="Endereço">
                {profile.data.addressLine}
                <br />
                {profile.data.city}/{profile.data.state} · CEP {formatCep(profile.data.postalCode)}
              </Item>
            </dl>
            <p className="mt-4 text-xs text-slate-500">
              Categoria, endereço e localização no mapa são definidos com a plataforma. Para mudar,
              fale com o suporte.
            </p>
          </Card>
        </div>
      )}
    </>
  );
}
