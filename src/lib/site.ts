// Endereço público do site (links absolutos, sitemap, Open Graph). Só NEXT_PUBLIC_* chega ao
// navegador; nenhum segredo aqui.
export const SITE_URL = (process.env['NEXT_PUBLIC_SITE_URL'] ?? 'http://localhost:3000').replace(
  /\/+$/,
  '',
);

// Só produção deve aparecer no Google. Staging e local ficam fora do índice.
export const INDEXABLE = process.env['NEXT_PUBLIC_INDEXABLE'] === 'true';

export const SITE_NAME = 'Assinatura Academia';
export const SITE_DESCRIPTION =
  'Uma assinatura, várias academias. Escolha o plano Bronze, Prata ou Ouro e treine em academias parceiras perto de você, com check-in pelo app.';
