import type { SelectHTMLAttributes } from 'react';
import { useId } from 'react';

export function Select({
  label,
  error,
  children,
  ...select
}: SelectHTMLAttributes<HTMLSelectElement> & { label: string; error?: string | undefined }) {
  const id = useId();
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium text-slate-700">
        {label}
      </label>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-erro` : undefined}
        className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30 aria-invalid:border-red-500"
        {...select}
      >
        {children}
      </select>
      {error ? (
        <p id={`${id}-erro`} className="text-sm text-red-600">
          {error}
        </p>
      ) : null}
    </div>
  );
}
