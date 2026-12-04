import type { PayoutRule } from '@assinatura-academia/contracts';
import {
  CategoriesResponseSchema,
  PayoutRulesResponseSchema,
} from '@assinatura-academia/contracts';
import type { Metadata } from 'next';
import { PayoutRuleForm } from '@/components/admin/PayoutRuleForm';
import { PageTitle } from '@/components/layout/AppShell';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { apiServer } from '@/lib/api/server';
import { formatCents, formatDateTime, formatIsoDate, todayIso } from '@/lib/format';

export const metadata: Metadata = { title: 'Regras de repasse' };

type RuleState = 'current' | 'scheduled' | 'past';

// A regra vigente de cada categoria é a de vigência mais recente que já começou.
function classify(rules: readonly PayoutRule[], today: string): Map<string, RuleState> {
  const states = new Map<string, RuleState>();
  const currentByCategory = new Map<string, PayoutRule>();
  for (const rule of rules) {
    if (rule.effectiveFrom > today) continue;
    const best = currentByCategory.get(rule.category.id);
    if (!best || rule.effectiveFrom > best.effectiveFrom) {
      currentByCategory.set(rule.category.id, rule);
    }
  }
  for (const rule of rules) {
    states.set(
      rule.id,
      rule.effectiveFrom > today
        ? 'scheduled'
        : currentByCategory.get(rule.category.id)?.id === rule.id
          ? 'current'
          : 'past',
    );
  }
  return states;
}

const STATE_BADGE = {
  current: <Badge tone="success">Vigente</Badge>,
  scheduled: <Badge tone="info">Agendada</Badge>,
  past: <Badge>Anterior</Badge>,
} as const;

export default async function PayoutRules() {
  const [rules, categories] = await Promise.all([
    apiServer('/admin/payout-rules', PayoutRulesResponseSchema),
    apiServer('/categories', CategoriesResponseSchema),
  ]);
  const today = todayIso();
  const states = rules.ok ? classify(rules.data.items, today) : new Map<string, RuleState>();

  return (
    <>
      <PageTitle description="Quanto a plataforma paga à academia por check-in confirmado, por categoria.">
        Regras de repasse
      </PageTitle>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {!rules.ok ? (
            <Alert tone="error">{rules.message}</Alert>
          ) : rules.data.items.length === 0 ? (
            <Alert tone="warning">
              Nenhuma regra cadastrada. Sem regra, check-ins não geram repasse.
            </Alert>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-slate-600">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Categoria
                    </th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">
                      Por check-in
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Vigência
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Situação
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Criada em
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rules.data.items.map((rule) => (
                    <tr key={rule.id}>
                      <td className="px-4 py-3 font-medium">{rule.category.name}</td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatCents(rule.amountPerCheckinCents)}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {formatIsoDate(rule.effectiveFrom)}
                      </td>
                      <td className="px-4 py-3">{STATE_BADGE[states.get(rule.id) ?? 'past']}</td>
                      <td className="px-4 py-3 text-slate-600">{formatDateTime(rule.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <Card title="Nova regra">
          {categories.ok ? (
            <PayoutRuleForm categories={categories.data.items} today={today} />
          ) : (
            <Alert tone="error">{categories.message}</Alert>
          )}
        </Card>
      </div>
    </>
  );
}
