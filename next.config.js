/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false, // Prevents double-mount rendering of Three.js canvas

  // Webpack config: mark native Node.js packages as external
  // so Next.js server bundles don't try to parse binary addons
  webpack: (config, { isServer }) => {
    if (isServer) {
      // sqlite3 uses native binary bindings — must stay external
      config.externals = config.externals || [];
      config.externals.push('sqlite3');
      config.externals.push('bcryptjs');
      config.externals.push('jsonwebtoken');
    }
    return config;
  },
};

module.exports = nextConfig;
