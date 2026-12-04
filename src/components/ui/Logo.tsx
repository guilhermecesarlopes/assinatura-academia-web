// Marca "Pulso": anel vermelho aberto com o check branco.
export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <path
        d="M52.78 20 A24 24 0 1 1 36.17 8.36"
        fill="none"
        stroke="#FF3B44"
        strokeWidth={7}
        strokeLinecap="round"
      />
      <path
        d="M21 33 L29 41 L47 21"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth={7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
