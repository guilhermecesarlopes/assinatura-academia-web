import Link from 'next/link';

// Provisório até a landing page (tarefa 41).
export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-6 px-6">
      <h1 className="text-4xl font-bold tracking-tight">Assinatura Academia</h1>
      <p className="text-lg text-slate-600">Uma assinatura, várias academias.</p>
      <div className="flex gap-3">
        <Link
          href="/entrar"
          className="rounded-lg bg-brand-600 px-4 py-2 font-medium text-white hover:bg-brand-700"
        >
          Entrar
        </Link>
        <Link
          href="/criar-conta"
          className="rounded-lg px-4 py-2 font-medium text-slate-700 ring-1 ring-slate-300 hover:bg-white"
        >
          Criar conta
        </Link>
      </div>
    </main>
  );
}
