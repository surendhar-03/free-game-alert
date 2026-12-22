/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'cdn1.epicgames.com' },
      { protocol: 'https', hostname: 'cdn.cloudflare.steamstatic.com' },
      { protocol: 'https', hostname: 'images.gog-statics.com' },
      { protocol: 'https', hostname: 'm.media-amazon.com' },
    ],
  },
}

module.exports = nextConfig
