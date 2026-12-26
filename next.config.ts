import type {NextConfig} from 'next';
import {PHASE_DEVELOPMENT_SERVER} from 'next/constants';

export default function createNextConfig(phase: string): NextConfig {
  return {
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? '.next-dev' : '.next',
    reactStrictMode: true,
    eslint: {
      ignoreDuringBuilds: true,
    },
    typescript: {
      ignoreBuildErrors: false,
    },
    // Allow access to remote image placeholder.
    images: {
      formats: ['image/avif', 'image/webp'],
      minimumCacheTTL: 0,
      localPatterns: [
        {
          pathname: '/api/photos/**',
        },
        {
          pathname: '/api/og/**',
        },
      ],
      remotePatterns: [
        {
          protocol: 'https',
          hostname: 'picsum.photos',
          port: '',
          pathname: '/**',
        },
      ],
    },
    output: 'standalone',
    outputFileTracingIncludes: { '/*': ['./src/db/supabase-ca.crt'] },
    transpilePackages: ['motion'],
    experimental: {
      webpackMemoryOptimizations: true,
      memoryBasedWorkersCount: true,
      preloadEntriesOnStart: false,
    },
    webpack: (config, {dev}) => {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      if (dev && process.env.DISABLE_HMR === 'true') {
        config.watchOptions = {
          ignored: /.*/,
        };
      }
      return config;
    },
  };
}
