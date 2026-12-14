import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // next/image only loads images from hosts listed here.
    // Our data uses placehold.co (not TMDB anymore), so that's the only host allowed.
    // No "search" key: each poster URL has a different ?text=..., so we can't pin one value.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "placehold.co",
        pathname: "/**",
      },
      // YouTube video thumbnails: img.youtube.com/vi/{key}/hqdefault.jpg
      {
        protocol: "https",
        hostname: "img.youtube.com",
        pathname: "/vi/**",
      },
    ],
  },
};

export default nextConfig;
