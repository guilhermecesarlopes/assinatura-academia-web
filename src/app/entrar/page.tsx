import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AuthCard } from '@/components/auth/AuthCard';
import { LoginForm } from '@/components/auth/LoginForm';
import { getMe, safeNext } from '@/lib/session';

export const metadata: Metadata = { title: 'Entrar' };

export default async function EntrarPage({
  searchParams,
}: {
  searchParams: Promise<{ para?: string }>;
}) {
  const next = safeNext((await searchParams).para);
  if (await getMe()) redirect(next);
  return (
    <AuthCard
      title="Entrar"
      footer={
        <>
          Ainda não tem conta?{' '}
          <Link
            href={`/criar-conta?para=${encodeURIComponent(next)}`}
            className="font-medium text-brand-700"
          >
            Criar conta
          </Link>
        </>
      }
    >
      <LoginForm next={next} />
    </AuthCard>
  );
}
