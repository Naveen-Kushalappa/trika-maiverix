import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'scdn.speedsize.com' },
      { protocol: 'https', hostname: 'www.cetaphil.in' },
      { protocol: 'https', hostname: 'www.ceraveindia.com' },
      { protocol: 'https', hostname: 'images.ctfassets.net' },
      { protocol: 'https', hostname: 'www.laroche-posay.co.in' },
      { protocol: 'https', hostname: 'theordinary.com' },
      { protocol: 'https', hostname: 'plumgoodness.com' },
      { protocol: 'https', hostname: 'www.dotandkey.com' },
      { protocol: 'https', hostname: 'www.paulaschoice.in' },
      { protocol: 'https', hostname: 'www.cosrx.com' },
      { protocol: 'https', hostname: 'onemg.gumlet.io' },
      { protocol: 'https', hostname: 'images-static.nykaa.com' },
      { protocol: 'https', hostname: 'www.reequil.com' },
      { protocol: 'https', hostname: 'aqualogica.in' },
      { protocol: 'https', hostname: 'm.media-amazon.com' },
      { protocol: 'https', hostname: 'res.cloudinary.com' },
      { protocol: 'https', hostname: 'smytten-image.gumlet.io' },
      { protocol: 'https', hostname: 'thedermaco.com' },
      { protocol: 'https', hostname: 'www.laroche-posay.us' },
      { protocol: 'https', hostname: 'www.simpleskincare.in' },
      { protocol: 'https', hostname: 'www.thedermaco.com' },
    ],
  },
};

export default nextConfig;
