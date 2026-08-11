import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: "5mb",
    },
    // Every page in this app (dashboard, day, activity, calendar) reads
    // fresh data from the database on every request — none of it is meant
    // to be cacheable. Next.js's default client-side router cache still
    // keeps "dynamic" pages around for 30 seconds after you navigate away,
    // so clicking back to a page you just changed data on (e.g. paying an
    // expense, then going to the Dashboard) could show stale numbers until
    // that window passed. Setting this to 0 makes every navigation fetch
    // fresh, so changes show up immediately without a manual refresh.
    staleTimes: {
      dynamic: 0,
    },
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "lh3.googleusercontent.com" }, // Google avatars
      { protocol: "https", hostname: "*.supabase.co" }, // Supabase storage (receipts, attachments)
    ],
  },
  eslint: {
    ignoreDuringBuilds: false,
  },
};

export default nextConfig;
