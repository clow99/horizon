/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  outputFileTracingRoot: process.cwd(),
  webpack(config) {
    const ignored = config.watchOptions?.ignored;
    const artifacts = /[\\/](?:output|artifacts|\.playwright-cli)[\\/]/;
    config.watchOptions = { ...config.watchOptions, ignored: ignored instanceof RegExp ? new RegExp(ignored.source + '|' + artifacts.source) : [...(Array.isArray(ignored) ? ignored : ignored ? [ignored] : []), "**/output/**", "**/.playwright-cli/**", "**/artifacts/**"] };
    return config;
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
        port: '',
        pathname: '/**',
      },
    ],
  },
};

export default nextConfig;
