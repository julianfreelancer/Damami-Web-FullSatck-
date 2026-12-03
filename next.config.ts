import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true, // the Vite app rendered inside <React.StrictMode>

  // Keep native / Node-only packages out of the bundler.
  serverExternalPackages: ['mongoose', 'bcryptjs', 'jsonwebtoken', 'nodemailer', 'cloudinary'],

  async rewrites() {
    // The Express app also exposed every router under /v1 as an alias.
    return [{ source: '/v1/:path*', destination: '/api/:path*' }];
  },
};

export default nextConfig;
