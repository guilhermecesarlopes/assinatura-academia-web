import { IntegrationStatusSchema } from '@assinatura-academia/contracts';
import type { Metadata } from 'next';
import { PageTitle } from '@/components/layout/AppShell';
import { Alert } from '@/components/ui/Alert';
import { Card } from '@/components/ui/Card';
import { apiServer } from '@/lib/api/server';

export const metadata: Metadata = { title: 'Admin' };

export default async function AdminHome() {
  const appmax = await apiServer('/admin/integrations/appmax', IntegrationStatusSchema);
  return (
    <>
      <PageTitle description="Visão geral da plataforma.">Início</PageTitle>
      <Card title="Pagamentos (Appmax)">
        {!appmax.ok ? (
          <Alert tone="error">{appmax.message}</Alert>
        ) : appmax.data.authenticated ? (
          <Alert tone="success">Conectado ao ambiente {appmax.data.environment}.</Alert>
        ) : (
          <Alert tone="warning">
            Ambiente {appmax.data.environment}: {appmax.data.error ?? 'não autenticado'}.
          </Alert>
        )}
      </Card>
    </>
  );
}
