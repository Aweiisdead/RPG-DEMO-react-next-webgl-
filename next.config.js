/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // 支持WebGL相关资源加载
  webpack: (config) => {
    config.module.rules.push({
      test: /\.(glsl|vert|frag)$/,
      use: 'raw-loader',
    });
    return config;
  },
};

module.exports = nextConfig;
