import type { Category, Plan } from '@assinatura-academia/contracts';
import {
  canAccessCategory,
  CategoriesResponseSchema,
  PlansResponseSchema,
} from '@assinatura-academia/contracts';
import type { Metadata } from 'next';
import Link from 'next/link';
import { apiServer } from '@/lib/api/server';
import { formatCents } from '@/lib/format';
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/site';

export const metadata: Metadata = { alternates: { canonical: '/' } };

const INTERVAL_LABEL = { monthly: '/mês', quarterly: '/trimestre', yearly: '/ano' } as const;

const STEPS = [
  {
    title: 'Escolha o plano',
    text: 'Bronze, Prata ou Ouro. Quanto maior o plano, mais academias liberadas.',
  },
  {
    title: 'Ache uma academia',
    text: 'No mapa do app você vê as parceiras perto de você e o quanto estão cheias agora.',
  },
  {
    title: 'Faça check-in',
    text: 'Chegou na academia? Toque em check-in e a recepção confirma sua entrada.',
  },
] as const;

const FAQ = [
  {
    q: 'Posso treinar em mais de uma academia?',
    a: 'Sim. A assinatura vale em todas as academias parceiras da categoria do seu plano e das categorias abaixo dela. No plano, um check-in por dia.',
  },
  {
    q: 'O que muda entre Bronze, Prata e Ouro?',
    a: 'Cada academia parceira tem uma categoria. O plano Ouro entra em todas, o Prata em Prata e Bronze, e o Bronze nas academias Bronze.',
  },
  {
    q: 'E se eu quiser treinar só de vez em quando?',
    a: 'Você pode comprar check-ins avulsos, sem assinatura, pagando por Pix ou cartão.',
  },
  {
    q: 'Como cancelo?',
    a: 'Pelo próprio app, a qualquer momento. O acesso continua até o fim do período já pago.',
  },
  {
    q: 'Tenho uma academia. Como entro na plataforma?',
    a: 'Faça o cadastro gratuito. Depois da análise, você recebe um valor fixo por check-in confirmado, pago direto na sua conta.',
  },
] as const;

function PlanCard({ plan, categories }: { plan: Plan; categories: readonly Category[] }) {
  const included = categories.filter((c) => canAccessCategory(plan.category.rank, c.rank));
  return (
    <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="text-lg font-semibold">{plan.name}</h3>
      <p className="mt-3">
        <span className="text-3xl font-bold tabular-nums">{formatCents(plan.priceCents)}</span>
        <span className="text-slate-500">{INTERVAL_LABEL[plan.interval]}</span>
      </p>
      <ul className="mt-4 space-y-1 text-sm text-slate-700">
        <li>✓ Academias {included.map((c) => c.name).join(', ')}</li>
        <li>✓ 1 check-in por dia</li>
        <li>✓ Cancele quando quiser</li>
      </ul>
    </div>
  );
}

export default async function Home() {
  const [plans, categories] = await Promise.all([
    apiServer('/plans', PlansResponseSchema),
    apiServer('/categories', CategoriesResponseSchema),
  ]);
  const planList = plans.ok ? plans.data.items : [];
  const categoryList = categories.ok ? categories.data.items : [];
  const cheapestSingle = categoryList.reduce<number | null>(
    (min, c) => (min === null || c.singleCheckinPriceCents < min ? c.singleCheckinPriceCents : min),
    null,
  );

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: SITE_NAME,
      url: SITE_URL,
      description: SITE_DESCRIPTION,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: FAQ.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        // JSON gerado aqui mesmo, sem entrada de usuário; "<" escapado por segurança.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link href="/" className="text-lg font-bold tracking-tight">
            {SITE_NAME}
          </Link>
          <nav aria-label="Principal" className="flex items-center gap-4 text-sm">
            <a href="#planos" className="hidden text-slate-700 hover:text-slate-900 sm:inline">
              Planos
            </a>
            <Link
              href="/cadastre-sua-academia"
              className="hidden text-slate-700 hover:text-slate-900 sm:inline"
            >
              Para academias
            </Link>
            <Link href="/entrar" className="font-medium text-brand-700 hover:underline">
              Entrar
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="bg-gradient-to-b from-white to-brand-50">
          <div className="mx-auto max-w-6xl px-4 py-20 text-center sm:py-28">
            <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight sm:text-6xl">
              Uma assinatura, <span className="text-brand-600">várias academias</span>.
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-600">
              Treine perto de casa, do trabalho ou de onde estiver. Escolha o plano, ache uma
              academia parceira no mapa e faça check-in pelo app.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <a
                href="#planos"
                className="rounded-lg bg-brand-600 px-6 py-3 font-medium text-white hover:bg-brand-700"
              >
                Ver planos
              </a>
              <Link
                href="/cadastre-sua-academia"
                className="rounded-lg bg-white px-6 py-3 font-medium text-slate-800 ring-1 ring-slate-300 hover:bg-slate-50"
              >
                Tenho uma academia
              </Link>
            </div>
            <p className="mt-6 text-sm text-slate-500">App para Android e iPhone em breve.</p>
          </div>
        </section>

        <section aria-labelledby="como-funciona" className="mx-auto max-w-6xl px-4 py-16">
          <h2 id="como-funciona" className="text-center text-3xl font-bold tracking-tight">
            Como funciona
          </h2>
          <ol className="mt-10 grid gap-6 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="rounded-2xl border border-slate-200 bg-white p-6">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-600 font-semibold text-white">
                  {i + 1}
                </span>
                <h3 className="mt-4 font-semibold">{s.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="planos" aria-labelledby="planos-titulo" className="bg-white">
          <div className="mx-auto max-w-6xl px-4 py-16">
            <h2 id="planos-titulo" className="text-center text-3xl font-bold tracking-tight">
              Planos
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-center text-slate-600">
              Cada plano libera as academias da sua categoria e das categorias abaixo.
            </p>
            {planList.length > 0 ? (
              <div className="mt-10 grid gap-6 md:grid-cols-3">
                {planList.map((p) => (
                  <PlanCard key={p.id} plan={p} categories={categoryList} />
                ))}
              </div>
            ) : (
              <p className="mt-10 text-center text-slate-500">
                Os planos aparecem aqui em instantes. Tente recarregar a página.
              </p>
            )}
            {cheapestSingle !== null ? (
              <p className="mt-8 text-center text-sm text-slate-600">
                Prefere sem assinatura? Check-in avulso a partir de{' '}
                <strong>{formatCents(cheapestSingle)}</strong>.
              </p>
            ) : null}
          </div>
        </section>

        <section aria-labelledby="academias" className="mx-auto max-w-6xl px-4 py-16">
          <div className="grid items-center gap-8 rounded-3xl bg-slate-900 p-8 text-white sm:p-12 md:grid-cols-2">
            <div>
              <h2 id="academias" className="text-3xl font-bold tracking-tight">
                Tem uma academia?
              </h2>
              <p className="mt-3 text-slate-300">
                Ocupe os horários vazios com alunos da plataforma. Você define quantas pessoas
                recebe por hora e ganha um valor fixo por check-in confirmado, pago direto na sua
                conta.
              </p>
            </div>
            <div className="md:text-right">
              <Link
                href="/cadastre-sua-academia"
                className="inline-flex rounded-lg bg-white px-6 py-3 font-medium text-slate-900 hover:bg-slate-100"
              >
                Cadastrar minha academia
              </Link>
              <p className="mt-2 text-sm text-slate-400">Cadastro gratuito, sem mensalidade.</p>
            </div>
          </div>
        </section>

        <section aria-labelledby="duvidas" className="mx-auto max-w-3xl px-4 pb-20">
          <h2 id="duvidas" className="text-center text-3xl font-bold tracking-tight">
            Dúvidas frequentes
          </h2>
          <div className="mt-8 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
            {FAQ.map((f) => (
              <details key={f.q} className="group p-5">
                <summary className="cursor-pointer list-none font-medium marker:hidden">
                  <span className="flex items-center justify-between gap-4">
                    {f.q}
                    <span className="text-slate-400 transition-transform group-open:rotate-45">
                      +
                    </span>
                  </span>
                </summary>
                <p className="mt-2 text-sm text-slate-600">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-sm text-slate-500">
          <p>
            © {new Date().getFullYear()} {SITE_NAME}
          </p>
          <nav aria-label="Rodapé" className="flex gap-4">
            <Link href="/cadastre-sua-academia" className="hover:text-slate-700">
              Para academias
            </Link>
            <Link href="/entrar" className="hover:text-slate-700">
              Entrar
            </Link>
            <Link href="/criar-conta" className="hover:text-slate-700">
              Criar conta
            </Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
