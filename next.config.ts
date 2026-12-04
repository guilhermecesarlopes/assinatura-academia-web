import type { NextConfig } from 'next';
import { API_URL } from './src/lib/api/config';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@assinatura-academia/contracts'],
  poweredByHeader: false,
  // O navegador fala com a API pelo mesmo domínio do site (/api/*). Assim o cookie de sessão do
  // Better Auth é de primeira parte: cookie entre dois subdomínios de workers.dev seria de
  // terceiros (workers.dev está na Public Suffix List) e os navegadores bloqueiam.
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${API_URL}/:path*` }];
  },
};

export default nextConfig;
