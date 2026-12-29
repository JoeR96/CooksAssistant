/** @type {import('next').NextConfig} */
const nextConfig = {
  // The VPS image runs the standalone server. See Dockerfile.
  output: 'standalone',
  // Recipe photos can come from any site, so an optimizer would let anyone make the server fetch and resize images.
  images: { unoptimized: true },
  serverExternalPackages: ['postgres'],
};

module.exports = nextConfig;
