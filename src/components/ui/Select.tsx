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
      <label htmlFor={id} className="block text-sm font-medium text-fg-soft">
        {label}
      </label>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-erro` : undefined}
        className="block w-full rounded-xl border border-line bg-raised px-3.5 py-2.5 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30 aria-invalid:border-red-500"
        {...select}
      >
        {children}
      </select>
      {error ? (
        <p id={`${id}-erro`} className="text-sm text-red-300">
          {error}
        </p>
      ) : null}
    </div>
  );
}
