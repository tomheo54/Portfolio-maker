/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    PORTFOLIO_PUBLIC_ONLY:
      process.env.PORTFOLIO_PUBLIC_ONLY ??
      (process.env.NETLIFY === 'true' ? 'true' : 'false'),
  },
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ['mammoth', 'jszip'],
};

export default nextConfig;
