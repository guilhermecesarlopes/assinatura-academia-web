import { CategoriesResponseSchema, ModalitiesResponseSchema } from '@assinatura-academia/contracts';
import type { Metadata } from 'next';
import Link from 'next/link';
import { GymSignupForm } from '@/components/gym-signup/GymSignupForm';
import { Alert } from '@/components/ui/Alert';
import { apiServer } from '@/lib/api/server';
import { getMe } from '@/lib/session';

export const metadata: Metadata = {
  title: 'Cadastre sua academia',
  description:
    'Receba alunos da Assinatura Academia e ganhe por check-in confirmado. Cadastro gratuito.',
  alternates: { canonical: '/cadastre-sua-academia' },
};

const NEXT = '/cadastre-sua-academia';

export default async function GymSignupPage() {
  const me = await getMe();
  const [categories, modalities] = me
    ? await Promise.all([
        apiServer('/categories', CategoriesResponseSchema),
        apiServer('/modalities', ModalitiesResponseSchema),
      ])
    : [null, null];

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Cadastre sua academia</h1>
      <p className="mt-2 text-slate-600">
        Receba alunos da plataforma e ganhe um valor fixo por check-in confirmado, pago direto na
        sua conta. A equipe analisa o cadastro e avisa quando for aprovado.
      </p>

      <ol className="mt-6 grid gap-3 text-sm sm:grid-cols-3">
        {[
          ['1. Cadastro', 'Dados da academia, endereço, capacidade e conta para receber.'],
          ['2. Análise', 'Conferimos os dados e definimos a categoria (Bronze, Prata ou Ouro).'],
          ['3. Recepção', 'Aprovada, sua equipe confirma as entradas pelo painel.'],
        ].map(([title, text]) => (
          <li key={title} className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="font-semibold">{title}</p>
            <p className="mt-1 text-slate-600">{text}</p>
          </li>
        ))}
      </ol>

      <div className="mt-8">
        {!me ? (
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-700">
              Para cadastrar, entre com a conta de quem vai cuidar da academia na plataforma (ela
              vira a dona do cadastro e depois adiciona a equipe).
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                href={`/criar-conta?para=${encodeURIComponent(NEXT)}`}
                className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
              >
                Criar conta
              </Link>
              <Link
                href={`/entrar?para=${encodeURIComponent(NEXT)}`}
                className="rounded-lg px-4 py-2 text-sm font-medium text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50"
              >
                Já tenho conta
              </Link>
            </div>
          </div>
        ) : !categories?.ok || !modalities?.ok ? (
          <Alert tone="error">
            {(!categories?.ok && categories?.message) ||
              (!modalities?.ok && modalities?.message) ||
              'Não foi possível carregar o formulário.'}
          </Alert>
        ) : (
          <GymSignupForm categories={categories.data.items} modalities={modalities.data.items} />
        )}
      </div>
    </main>
  );
}
