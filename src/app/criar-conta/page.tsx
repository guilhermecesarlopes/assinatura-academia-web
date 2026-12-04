import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AuthCard } from '@/components/auth/AuthCard';
import { SignUpForm } from '@/components/auth/SignUpForm';
import { getMe, safeNext } from '@/lib/session';

export const metadata: Metadata = { title: 'Criar conta' };

export default async function CriarContaPage({
  searchParams,
}: {
  searchParams: Promise<{ para?: string }>;
}) {
  const next = safeNext((await searchParams).para);
  if (await getMe()) redirect(next);
  return (
    <AuthCard
      title="Criar conta"
      footer={
        <>
          Já tem conta?{' '}
          <Link
            href={`/entrar?para=${encodeURIComponent(next)}`}
            className="font-medium text-brand-700"
          >
            Entrar
          </Link>
        </>
      }
    >
      <SignUpForm next={next} />
    </AuthCard>
  );
}
