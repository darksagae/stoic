/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  allowedDevOrigins: ['127.0.0.1', 'localhost'],
  outputFileTracingExcludes: { '/*': ['./.local/**'] },
};
module.exports = nextConfig;
