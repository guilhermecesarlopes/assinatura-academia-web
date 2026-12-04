// URL da API. Entra no build (NEXT_PUBLIC_API_URL por ambiente: ver .github/workflows/deploy.yml e
// as variáveis de build do Workers Builds). Sem barra no fim.
export const API_URL = (process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:8787').replace(
  /\/+$/,
  '',
);
