import { AdminGymDetailSchema, CategoriesResponseSchema } from '@assinatura-academia/contracts';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { GymReviewForm } from '@/components/admin/GymReviewForm';
import { GymStatusBadge } from '@/components/admin/GymStatusBadge';
import { PageTitle } from '@/components/layout/AppShell';
import { Alert } from '@/components/ui/Alert';
import { Card } from '@/components/ui/Card';
import { apiServer } from '@/lib/api/server';
import { formatDateTime } from '@/lib/format';

export const metadata: Metadata = { title: 'Academia' };

const ACCOUNT_TYPE = { checking: 'Corrente', savings: 'Poupança' } as const;

function Item({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-sm text-slate-900">{children}</dd>
    </div>
  );
}

export default async function AdminGymDetail({ params }: { params: Promise<{ gymId: string }> }) {
  const { gymId } = await params;
  const [res, categories] = await Promise.all([
    apiServer(`/admin/gyms/${encodeURIComponent(gymId)}`, AdminGymDetailSchema),
    apiServer('/categories', CategoriesResponseSchema),
  ]);
  if (!res.ok && (res.status === 404 || res.status === 400)) notFound();

  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/admin/academias" className="text-brand-700 hover:underline">
          ← Academias
        </Link>
      </p>
      {!res.ok ? (
        <Alert tone="error">{res.message}</Alert>
      ) : (
        <>
          <PageTitle description={`${res.data.city}/${res.data.state}`}>
            <span className="flex flex-wrap items-center gap-3">
              {res.data.name} <GymStatusBadge status={res.data.status} />
            </span>
          </PageTitle>
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <Card title="Cadastro">
                <dl className="grid gap-4 sm:grid-cols-2">
                  <Item label="Razão social">{res.data.legalName ?? '—'}</Item>
                  <Item label="CNPJ">{res.data.cnpj ?? '—'}</Item>
                  <Item label="Telefone">{res.data.phone ?? '—'}</Item>
                  <Item label="Categoria">{res.data.category.name}</Item>
                  <Item label="Endereço">
                    {res.data.addressLine} — CEP {res.data.postalCode}
                  </Item>
                  <Item label="Localização">
                    <a
                      href={`https://www.openstreetmap.org/?mlat=${res.data.latitude}&mlon=${res.data.longitude}#map=17/${res.data.latitude}/${res.data.longitude}`}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="text-brand-700 hover:underline"
                    >
                      Ver no mapa
                    </a>
                  </Item>
                  <Item label="Modalidades">
                    {res.data.modalities.length > 0 ? res.data.modalities.join(', ') : '—'}
                  </Item>
                  <Item label="Capacidade por hora">{res.data.defaultHourlyCapacity}</Item>
                  <Item label="Raio do check-in">{res.data.checkinRadiusM} m</Item>
                  <Item label="Cadastrada em">{formatDateTime(res.data.createdAt)}</Item>
                  <Item label="Aprovada em">
                    {res.data.approvedAt ? formatDateTime(res.data.approvedAt) : '—'}
                  </Item>
                </dl>
              </Card>
              <Card title="Conta para repasse">
                {res.data.payoutAccount ? (
                  <dl className="grid gap-4 sm:grid-cols-2">
                    <Item label="Titular">{res.data.payoutAccount.holderName}</Item>
                    <Item label="Banco">{res.data.payoutAccount.bankCode}</Item>
                    <Item label="Agência">{res.data.payoutAccount.branch}</Item>
                    <Item label="Conta">
                      {res.data.payoutAccount.accountMasked} (
                      {ACCOUNT_TYPE[res.data.payoutAccount.type]})
                    </Item>
                  </dl>
                ) : (
                  <Alert tone="warning">A academia ainda não informou a conta de repasse.</Alert>
                )}
              </Card>
            </div>
            <Card title="Decisão">
              {categories.ok ? (
                <GymReviewForm
                  gymId={res.data.id}
                  status={res.data.status}
                  currentCategoryId={res.data.category.id}
                  categories={categories.data.items}
                />
              ) : (
                <Alert tone="error">{categories.message}</Alert>
              )}
            </Card>
          </div>
        </>
      )}
    </>
  );
}
