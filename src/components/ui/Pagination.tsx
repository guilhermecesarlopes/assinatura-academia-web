import Link from 'next/link';

// Paginação por cursor: a API só dá o próximo cursor, então a volta é para o início da lista.
export function Pagination({
  firstHref,
  nextHref,
  hasCursor,
}: {
  firstHref: string;
  nextHref: string | null;
  hasCursor: boolean;
}) {
  if (!hasCursor && !nextHref) return null;
  return (
    <div className="mt-4 flex justify-between text-sm">
      {hasCursor ? (
        <Link href={firstHref} className="text-brand-700 hover:underline">
          ← Início da lista
        </Link>
      ) : (
        <span />
      )}
      {nextHref ? (
        <Link href={nextHref} className="text-brand-700 hover:underline">
          Próxima página →
        </Link>
      ) : null}
    </div>
  );
}
