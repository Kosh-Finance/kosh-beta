import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Enable transpilation of monorepo packages
  transpilePackages: ['@kosh/shared'],

  // Webpack config for Midnight SDK (WASM + browser-only modules)
  webpack: (config, { isServer }) => {
    // Midnight SDK requires some browser-only globals
    if (isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
      };
    }

    // Support WASM modules used by compact-runtime
    config.experiments = {
      ...config.experiments,
      asyncWebAssembly: true,
      layers: true,
    };

    return config;
  },

  // Headers for WASM support
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'Cross-Origin-Embedder-Policy', value: 'require-corp' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
        ],
      },
    ];
  },
};

export default nextConfig;
