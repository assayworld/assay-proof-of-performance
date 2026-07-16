/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@assay/shared", "@assay/ingestion"],
};

export default nextConfig;
