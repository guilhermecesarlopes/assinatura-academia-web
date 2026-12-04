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
    <div className="flex flex-col rounded-2xl border border-line bg-surface p-6 shadow-sm">
      <h3 className="text-lg font-semibold">{plan.name}</h3>
      <p className="mt-3">
        <span className="text-3xl font-bold tabular-nums">{formatCents(plan.priceCents)}</span>
        <span className="text-fg-muted">{INTERVAL_LABEL[plan.interval]}</span>
      </p>
      <ul className="mt-4 space-y-1 text-sm text-fg-soft">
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
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link href="/" className="text-lg font-bold tracking-tight">
            {SITE_NAME}
          </Link>
          <nav aria-label="Principal" className="flex items-center gap-4 text-sm">
            <a href="#planos" className="hidden text-fg-soft hover:text-fg sm:inline">
              Planos
            </a>
            <Link
              href="/cadastre-sua-academia"
              className="hidden text-fg-soft hover:text-fg sm:inline"
            >
              Para academias
            </Link>
            <Link href="/entrar" className="font-medium text-link hover:underline">
              Entrar
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="bg-gradient-to-b from-surface to-brand-50">
          <div className="mx-auto max-w-6xl px-4 py-20 text-center sm:py-28">
            <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight sm:text-6xl">
              Uma assinatura, <span className="text-link">várias academias</span>.
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-fg-muted">
              Treine perto de casa, do trabalho ou de onde estiver. Escolha o plano, ache uma
              academia parceira no mapa e faça check-in pelo app.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <a
                href="#planos"
                className="rounded-full bg-brand-600 px-6 py-3 font-medium text-white hover:bg-brand-700"
              >
                Ver planos
              </a>
              <Link
                href="/cadastre-sua-academia"
                className="rounded-lg bg-surface px-6 py-3 font-medium text-fg ring-1 ring-line hover:bg-raised"
              >
                Tenho uma academia
              </Link>
            </div>
            <p className="mt-6 text-sm text-fg-muted">App para Android e iPhone em breve.</p>
          </div>
        </section>

        <section aria-labelledby="como-funciona" className="mx-auto max-w-6xl px-4 py-16">
          <h2 id="como-funciona" className="text-center text-3xl font-bold tracking-tight">
            Como funciona
          </h2>
          <ol className="mt-10 grid gap-6 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="rounded-2xl border border-line bg-surface p-6">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-600 font-semibold text-white">
                  {i + 1}
                </span>
                <h3 className="mt-4 font-semibold">{s.title}</h3>
                <p className="mt-1 text-sm text-fg-muted">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="planos" aria-labelledby="planos-titulo" className="bg-surface">
          <div className="mx-auto max-w-6xl px-4 py-16">
            <h2 id="planos-titulo" className="text-center text-3xl font-bold tracking-tight">
              Planos
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-center text-fg-muted">
              Cada plano libera as academias da sua categoria e das categorias abaixo.
            </p>
            {planList.length > 0 ? (
              <div className="mt-10 grid gap-6 md:grid-cols-3">
                {planList.map((p) => (
                  <PlanCard key={p.id} plan={p} categories={categoryList} />
                ))}
              </div>
            ) : (
              <p className="mt-10 text-center text-fg-muted">
                Os planos aparecem aqui em instantes. Tente recarregar a página.
              </p>
            )}
            {cheapestSingle !== null ? (
              <p className="mt-8 text-center text-sm text-fg-muted">
                Prefere sem assinatura? Check-in avulso a partir de{' '}
                <strong>{formatCents(cheapestSingle)}</strong>.
              </p>
            ) : null}
          </div>
        </section>

        <section aria-labelledby="academias" className="mx-auto max-w-6xl px-4 py-16">
          <div className="grid items-center gap-8 rounded-3xl bg-raised p-8 text-white sm:p-12 md:grid-cols-2">
            <div>
              <h2 id="academias" className="text-3xl font-bold tracking-tight">
                Tem uma academia?
              </h2>
              <p className="mt-3 text-fg-faint">
                Ocupe os horários vazios com alunos da plataforma. Você define quantas pessoas
                recebe por hora e ganha um valor fixo por check-in confirmado, pago direto na sua
                conta.
              </p>
            </div>
            <div className="md:text-right">
              <Link
                href="/cadastre-sua-academia"
                className="inline-flex rounded-lg bg-surface px-6 py-3 font-medium text-fg hover:bg-raised"
              >
                Cadastrar minha academia
              </Link>
              <p className="mt-2 text-sm text-fg-faint">Cadastro gratuito, sem mensalidade.</p>
            </div>
          </div>
        </section>

        <section aria-labelledby="duvidas" className="mx-auto max-w-3xl px-4 pb-20">
          <h2 id="duvidas" className="text-center text-3xl font-bold tracking-tight">
            Dúvidas frequentes
          </h2>
          <div className="mt-8 divide-y divide-line rounded-2xl border border-line bg-surface">
            {FAQ.map((f) => (
              <details key={f.q} className="group p-5">
                <summary className="cursor-pointer list-none font-medium marker:hidden">
                  <span className="flex items-center justify-between gap-4">
                    {f.q}
                    <span className="text-fg-faint transition-transform group-open:rotate-45">
                      +
                    </span>
                  </span>
                </summary>
                <p className="mt-2 text-sm text-fg-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-sm text-fg-muted">
          <p>
            © {new Date().getFullYear()} {SITE_NAME}
          </p>
          <nav aria-label="Rodapé" className="flex gap-4">
            <Link href="/cadastre-sua-academia" className="hover:text-fg-soft">
              Para academias
            </Link>
            <Link href="/entrar" className="hover:text-fg-soft">
              Entrar
            </Link>
            <Link href="/criar-conta" className="hover:text-fg-soft">
              Criar conta
            </Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
