import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

// Só as páginas públicas. Painéis e login ficam de fora.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE_URL}/cadastre-sua-academia`, changeFrequency: 'monthly', priority: 0.8 },
  ];
}
