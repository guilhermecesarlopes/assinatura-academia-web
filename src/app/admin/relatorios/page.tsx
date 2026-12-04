import type { Metadata } from 'next';
import { ReportDownloads } from '@/components/admin/ReportDownloads';
import { PageTitle } from '@/components/layout/AppShell';
import { monthStartIso, todayIso } from '@/lib/format';

export const metadata: Metadata = { title: 'Relatórios' };

export default function Reports() {
  const today = todayIso();
  return (
    <>
      <PageTitle description="Exporte os números do período para conferência e contabilidade.">
        Relatórios
      </PageTitle>
      <ReportDownloads defaultFrom={monthStartIso(today)} defaultTo={today} />
    </>
  );
}
