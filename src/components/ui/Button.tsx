import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

// Pílulas da identidade Pulso: vermelho só na ação principal; o resto é contorno ou texto.
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-brand-600 font-extrabold text-white hover:bg-brand-700 disabled:bg-brand-600/50',
  secondary:
    'bg-transparent font-bold text-fg ring-1 ring-white/20 hover:bg-raised disabled:text-fg-faint',
  danger:
    'bg-transparent font-bold text-red-300 ring-1 ring-red-500/50 hover:bg-red-500/15 disabled:opacity-50',
  ghost: 'font-bold text-fg-soft hover:bg-raised hover:text-fg',
};

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-full px-5 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 disabled:cursor-not-allowed ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}
