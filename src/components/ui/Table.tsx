import type { ReactNode } from 'react';

// Tabela padrão do painel: cabeçalho + linhas, com rolagem horizontal em telas pequenas.
export function Table({ head, children }: { head: readonly ReactNode[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-3xl border border-white/10 bg-surface">
      <table className="min-w-full divide-y divide-line text-sm">
        <thead className="text-left text-fg-muted">
          <tr>
            {head.map((h, i) => (
              <th key={i} scope="col" className="px-4 py-3 font-medium whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}

export function Td({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <td className={`px-4 py-3 ${className}`}>{children}</td>;
}
