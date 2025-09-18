/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['kinematics-ts'],
  webpack: (config, { isServer }) => {
    // Don't resolve Node.js modules on the client side
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
        os: false,
      };
    }
    return config;
  },
}

module.exports = nextConfig