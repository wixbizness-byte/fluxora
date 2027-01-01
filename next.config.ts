import type { NextConfig } from "next";

const PROMPTS_ORIGIN = "https://fluxora-prompt-gallery.vercel.app";
const TOOLS_ORIGIN = "https://tool-directory-ochre.vercel.app";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      {protocol:"https",hostname:"media.fluxora.wiki",pathname:"/homepage/tools/**"},
      {protocol:"https",hostname:"media.fluxora.wiki",pathname:"/homepage/hero/**"},
      {protocol:"https",hostname:"media.fluxora.wiki",pathname:"/community/**"},
      {protocol:"https",hostname:"fluxora-tool-directory-media.ppopsoda3.workers.dev",pathname:"/media/directory/cards/**"},
    ],
  },
  async redirects() {
    return [
      { source: "/prompts/redeem", destination: "/redeem", permanent: false },
      { source: "/prompts/redeem/admin", destination: "/admin/redeem", permanent: false },
      { source: "/redeem/admin", destination: "/admin/redeem", permanent: false },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/ads",
        destination: `${PROMPTS_ORIGIN}/prompts/ads`,
      },
      {
        source: "/ads/:path*",
        destination: `${PROMPTS_ORIGIN}/prompts/ads/:path*`,
      },
      {
        source: "/refer/admin",
        destination: `${PROMPTS_ORIGIN}/prompts/admin/referrals`,
      },
      {
        source: "/refer/admin/tree",
        destination: `${PROMPTS_ORIGIN}/prompts/admin/referrals/tree`,
      },
      {
        source: "/refer/admin/risk",
        destination: `${PROMPTS_ORIGIN}/prompts/admin/referral-risk`,
      },
      {
        source: "/prompts",
        destination: `${PROMPTS_ORIGIN}/prompts`,
      },
      {
        source: "/prompts/:path*",
        destination: `${PROMPTS_ORIGIN}/prompts/:path*`,
      },
      {
        source: "/trial",
        destination: `${TOOLS_ORIGIN}/tools/trial`,
      },
      {
        source: "/trial/:path*",
        destination: `${TOOLS_ORIGIN}/tools/trial/:path*`,
      },
      {
        source: "/legacy",
        destination: `${TOOLS_ORIGIN}/tools/legacy`,
      },
      {
        source: "/legacy/:path*",
        destination: `${TOOLS_ORIGIN}/tools/legacy/:path*`,
      },
      {
        source: "/tools",
        destination: `${TOOLS_ORIGIN}/tools`,
      },
      {
        source: "/tools/:path*",
        destination: `${TOOLS_ORIGIN}/tools/:path*`,
      },
    ];
  },
};

export default nextConfig;
