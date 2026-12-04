import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { LogoutButton } from '@/components/auth/LogoutButton';
import { requireUser } from '@/lib/session';

export const metadata: Metadata = { title: 'Sua conta' };

// Porta de entrada depois do login: manda cada um para o painel certo.
export default async function ContaPage() {
  const me = await requireUser('/conta');
  if (me.role === 'admin') redirect('/admin');
  if (me.gyms.length > 0) redirect('/academia');
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-4 px-6">
      <h1 className="text-2xl font-semibold">Olá, {me.name.split(' ')[0]}</h1>
      <p className="text-slate-600">
        O painel web é para academias parceiras e para a equipe da plataforma. Para treinar, use o
        app Assinatura Academia no celular.
      </p>
      <p className="text-slate-600">
        Tem uma academia?{' '}
        <Link href="/cadastre-sua-academia" className="font-medium text-brand-700">
          Cadastre como parceira
        </Link>
        .
      </p>
      <div>
        <LogoutButton />
      </div>
    </main>
  );
}
