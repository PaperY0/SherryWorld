import type { NextConfig } from 'next';
const config: NextConfig = {
  poweredByHeader: false, devIndicators: false,
  headers() {
    const headers = [{ key: 'Access-Control-Allow-Origin', value: '*' }];
    return [
      { source: '/weaver/art/:file', headers },
      { source: '/effects/ruthie.woff2', headers },
    ];
  },
  async redirects() { return process.env.VERCEL ? [{ source: '/', destination: '/stage', permanent: false }] : []; },
};
export default config;
