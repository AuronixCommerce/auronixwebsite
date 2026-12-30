/** @type {import('next').NextConfig} */
const nextConfig = {
  distDir: process.env.NODE_ENV === 'development' ? '.next-dev' : '.next',
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: { unoptimized: true },
  serverExternalPackages: ['pdfjs-dist'],
  outputFileTracingIncludes: { '/api/public/insights/*/pdf': ['./public/fonts/manrope-400.ttf','./public/fonts/manrope-700.ttf'], '/api/aio/chat': ['./public/fonts/manrope-400.ttf','./public/fonts/manrope-700.ttf','./public/auronix-signature.jpeg'], '/api/admin/aio3/chat': ['./public/fonts/manrope-400.ttf','./public/fonts/manrope-700.ttf','./public/auronix-signature.jpeg'], '/api/aio3/preview/chat': ['./public/fonts/manrope-400.ttf','./public/fonts/manrope-700.ttf','./public/auronix-signature.jpeg'], '/api/developers/receipts/*':['./public/fonts/manrope-400.ttf','./public/fonts/manrope-700.ttf','./public/auronix-signature.jpeg'], '/api/admin/knowledge':['./node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs'], '/api/aio/transcript': ['./public/fonts/manrope-400.ttf','./public/fonts/manrope-700.ttf','./public/auronix-signature.jpeg'] },
  async redirects() {
    const logo = 'https://pub-6d8ed6ce9591489c885eda64cf2ea10f.r2.dev/AuronixCommerceLLC/AuronixNewLogo.jpeg';
    return [{ source:'/snuzeiiii', destination:'/scout', permanent:true }, { source:'/portfolio', destination:'https://shop.auronixcommerce.com/', permanent:true },{ source:'/products', destination:'https://shop.auronixcommerce.com/', permanent:true }, ...['/favicon.ico', '/apple-touch-icon.png', '/apple-touch-icon-precomposed.png'].map((source) => ({
      source,
      destination: logo,
      permanent: true,
    }))];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
        ],
      },
      { source: '/account/:path*', headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }, { key: 'Cache-Control', value: 'private, no-store' }, { key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
      { source: '/reset-password', headers: [{ key: 'Referrer-Policy', value: 'no-referrer' },{ key: 'Cache-Control', value: 'no-store' },{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
    ];
  },
};

module.exports = nextConfig;
