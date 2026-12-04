'use client';

import { MAX_REPORT_DAYS, ReportQuerySchema } from '@assinatura-academia/contracts';
import { useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Card } from '@/components/ui/Card';
import { Field } from '@/components/ui/Field';
import { apiDownloadUrl } from '@/lib/api/client';

const REPORTS = [
  {
    path: '/admin/reports/revenue.csv',
    title: 'Receita',
    description:
      'Pagamentos confirmados no período (assinaturas e check-ins avulsos), incluindo os estornados depois.',
  },
  {
    path: '/admin/reports/payouts.csv',
    title: 'Repasses',
    description:
      'Um lançamento por check-in confirmado no período, com o valor devido e o repasse em que entrou.',
  },
] as const;

const LINK =
  'inline-flex items-center justify-center rounded-full bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700';

export function ReportDownloads({
  defaultFrom,
  defaultTo,
}: {
  defaultFrom: string;
  defaultTo: string;
}) {
  const [from, setFrom] = useState(defaultFrom);
  const [to, setTo] = useState(defaultTo);
  const parsed = ReportQuerySchema.safeParse({ from, to });
  const query = parsed.success ? new URLSearchParams(parsed.data).toString() : null;

  return (
    <div className="space-y-6">
      <Card title="Período">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="De" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          <Field label="Até" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        {!parsed.success ? (
          <div className="mt-4">
            <Alert tone="warning">
              Escolha datas válidas: o início antes do fim e no máximo {MAX_REPORT_DAYS} dias.
            </Alert>
          </div>
        ) : null}
      </Card>
      <div className="grid gap-6 md:grid-cols-2">
        {REPORTS.map((r) => (
          <Card key={r.path} title={r.title}>
            <p className="mb-4 text-sm text-fg-muted">{r.description}</p>
            {query ? (
              <a href={apiDownloadUrl(`${r.path}?${query}`)} download className={LINK}>
                Baixar CSV
              </a>
            ) : (
              <span className={`${LINK} cursor-not-allowed opacity-50`} aria-disabled="true">
                Baixar CSV
              </span>
            )}
          </Card>
        ))}
      </div>
      <p className="text-sm text-fg-muted">
        Arquivos separados por ponto e vírgula, com vírgula decimal: abrem direto no Excel. Datas no
        horário de Brasília. Sem dados pessoais de atletas.
      </p>
    </div>
  );
}
