'use client';

import { useRouter } from 'next/navigation';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { signUp } from '@/lib/auth';

export function SignUpForm({ next }: { next: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const password = String(form.get('password') ?? '');
    if (password.length < 8) {
      setError('A senha precisa ter pelo menos 8 caracteres.');
      return;
    }
    setPending(true);
    setError(null);
    const res = await signUp(
      String(form.get('name') ?? '').trim(),
      String(form.get('email') ?? '').trim(),
      password,
    );
    if (!res.ok) {
      setPending(false);
      setError(
        res.status === 422 || res.code === 'unprocessable'
          ? 'Já existe uma conta com este e-mail.'
          : res.message,
      );
      return;
    }
    router.replace(next);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Field label="Nome completo" name="name" autoComplete="name" required />
      <Field label="E-mail" name="email" type="email" autoComplete="email" required />
      <Field
        label="Senha"
        name="password"
        type="password"
        autoComplete="new-password"
        hint="Pelo menos 8 caracteres."
        required
      />
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? 'Criando…' : 'Criar conta'}
      </Button>
    </form>
  );
}
