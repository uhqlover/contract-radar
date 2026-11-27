import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

// STATIC_EXPORT=1 → dossier out/ de fichiers statiques (déploiement sans build Vercel).
// Les en-têtes sont alors fournis par vercel.json, car `headers()` n'existe pas en export statique.
const staticExport = process.env.STATIC_EXPORT === "1";

const nextConfig: NextConfig = {
  // cacheComponents (PPR) n'est pas compatible avec l'export statique.
  ...(staticExport ? { output: "export" as const } : { cacheComponents: true, partialPrefetching: true }),
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  ...(staticExport
    ? {}
    : {
        async headers() {
          return [{ source: "/:path*", headers: securityHeaders }];
        },
      }),
};

export default nextConfig;
