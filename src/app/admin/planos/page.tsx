import { AdminPlansResponseSchema, CategoriesResponseSchema } from '@assinatura-academia/contracts';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { CategoryRow } from '@/components/admin/CategoryRow';
import { NewCategoryForm } from '@/components/admin/NewCategoryForm';
import { NewPlanForm } from '@/components/admin/NewPlanForm';
import { PlanRow } from '@/components/admin/PlanRow';
import { PageTitle } from '@/components/layout/AppShell';
import { Alert } from '@/components/ui/Alert';
import { Card } from '@/components/ui/Card';

import { apiServer } from '@/lib/api/server';

export const metadata: Metadata = { title: 'Planos e preços' };

function Th({ children, right = false }: { children: ReactNode; right?: boolean }) {
  return (
    <th scope="col" className={`px-4 py-3 font-medium ${right ? 'text-right' : ''}`}>
      {children}
    </th>
  );
}

function SimpleTable({ head, children }: { head: ReactNode; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <thead className="bg-slate-50 text-left text-slate-600">
          <tr>{head}</tr>
        </thead>
        <tbody className="divide-y divide-slate-100">{children}</tbody>
      </table>
    </div>
  );
}

export default async function AdminCatalog() {
  const [plans, categories] = await Promise.all([
    apiServer('/admin/plans', AdminPlansResponseSchema),
    apiServer('/categories', CategoriesResponseSchema),
  ]);
  const nextRank = categories.ok ? Math.max(0, ...categories.data.items.map((c) => c.rank)) + 1 : 1;

  return (
    <>
      <PageTitle description="Planos vendidos na vitrine e preço do check-in avulso por categoria.">
        Planos e preços
      </PageTitle>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          <section>
            <h2 className="mb-1 text-base font-semibold text-slate-900">Planos</h2>
            <p className="mb-3 text-sm text-slate-600">
              O preço de um plano não muda depois de criado, porque a recorrência continua cobrando
              o valor da assinatura. Para mudar o preço, crie um plano novo e desative o antigo:
              quem já assina segue no preço antigo.
            </p>
            {!plans.ok ? (
              <Alert tone="error">{plans.message}</Alert>
            ) : plans.data.items.length === 0 ? (
              <Alert tone="warning">Nenhum plano cadastrado. A vitrine fica vazia.</Alert>
            ) : (
              <SimpleTable
                head={
                  <>
                    <Th>Plano</Th>
                    <Th>Categoria</Th>
                    <Th>Cobrança</Th>
                    <Th right>Preço</Th>
                    <Th right>Assinaturas</Th>
                    <Th>Situação</Th>
                    <Th>
                      <span className="sr-only">Ações</span>
                    </Th>
                  </>
                }
              >
                {plans.data.items.map((plan) => (
                  <PlanRow key={`${plan.id}-${plan.name}-${plan.active}`} plan={plan} />
                ))}
              </SimpleTable>
            )}
          </section>

          <section>
            <h2 className="mb-1 text-base font-semibold text-slate-900">Categorias</h2>
            <p className="mb-3 text-sm text-slate-600">
              O nível define o acesso: um plano de nível N entra nas academias de nível N ou menor.
              Por isso o nível não muda; nome e preço do avulso podem mudar.
            </p>
            {!categories.ok ? (
              <Alert tone="error">{categories.message}</Alert>
            ) : (
              <SimpleTable
                head={
                  <>
                    <Th>Categoria</Th>
                    <Th>Nível</Th>
                    <Th right>Check-in avulso</Th>
                    <Th>
                      <span className="sr-only">Ações</span>
                    </Th>
                  </>
                }
              >
                {categories.data.items.map((c) => (
                  <CategoryRow
                    key={`${c.id}-${c.name}-${c.singleCheckinPriceCents}`}
                    category={c}
                  />
                ))}
              </SimpleTable>
            )}
          </section>
        </div>

        <div className="space-y-6">
          <Card title="Novo plano">
            {categories.ok ? (
              <NewPlanForm categories={categories.data.items} />
            ) : (
              <Alert tone="error">{categories.message}</Alert>
            )}
          </Card>
          {categories.ok ? (
            <Card title="Nova categoria">
              <NewCategoryForm nextRank={nextRank} />
            </Card>
          ) : null}
        </div>
      </div>
    </>
  );
}
