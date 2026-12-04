import Link from 'next/link';
import { PageTitle } from '@/components/layout/AppShell';
import { requireGym } from '@/lib/session';

const ROLE_LABEL = {
  owner: 'dono',
  manager: 'gestor',
  receptionist: 'recepção',
  admin: 'admin da plataforma',
} as const;

const SECTIONS = [
  {
    path: 'recepcao',
    title: 'Recepção',
    text: 'Confirme a entrada de quem fez check-in pelo app.',
    leaderOnly: false,
  },
  {
    path: 'perfil',
    title: 'Perfil',
    text: 'Nome, telefone, modalidades e raio do check-in que o atleta vê no app.',
    leaderOnly: true,
  },
  {
    path: 'capacidade',
    title: 'Capacidade',
    text: 'Quantas pessoas da plataforma você recebe por hora, por dia da semana.',
    leaderOnly: true,
  },
  {
    path: 'equipe',
    title: 'Equipe',
    text: 'Gestores e recepcionistas com acesso ao painel.',
    leaderOnly: true,
  },
  {
    path: 'extrato',
    title: 'Extrato',
    text: 'Valor a receber e repasses pagos pela plataforma.',
    leaderOnly: true,
  },
] as const;

export default async function GymHome({ params }: { params: Promise<{ gymId: string }> }) {
  const { gymId } = await params;
  const { gym } = await requireGym(gymId, `/academia/${gymId}`);
  const leader = gym.role !== 'receptionist';
  return (
    <>
      <PageTitle description={`Você está como ${ROLE_LABEL[gym.role]}.`}>{gym.name}</PageTitle>
      <div className="grid gap-4 sm:grid-cols-2">
        {SECTIONS.filter((s) => leader || !s.leaderOnly).map((s) => (
          <Link
            key={s.path}
            href={`/academia/${gymId}/${s.path}`}
            className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-colors hover:border-brand-300"
          >
            <h2 className="font-semibold">{s.title}</h2>
            <p className="mt-1 text-sm text-slate-600">{s.text}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
