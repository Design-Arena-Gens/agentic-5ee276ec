/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverActions: {
      allowedOrigins: ["https://generativelanguage.googleapis.com"]
    }
  },
  eslint: {
    dirs: ["app", "components", "lib"]
  }
};

export default nextConfig;
