import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  sassOptions: {
    loadPaths: ["./src/styles"],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "5mb",
    },
  },
  allowedDevOrigins: ['192.168.1.36'],
  // Redirections des anciennes routes anglaises vers les routes françaises
  async redirects() {
    return [
      { source: "/about", destination: "/a-propos", permanent: true },
      { source: "/custom-form/:token", destination: "/formulaire/:token", permanent: true },
      { source: "/legal", destination: "/mentions-legales", permanent: true },
      { source: "/offers", destination: "/offres", permanent: true },
      { source: "/offers/:slug", destination: "/offres/:slug", permanent: true },
      { source: "/privacy", destination: "/politique-confidentialite", permanent: true },
      { source: "/schedule/:token", destination: "/agenda/:token", permanent: true },
      { source: "/dashboard/schedule", destination: "/dashboard/agenda", permanent: true },
    ];
  },
  // Configuration pour l'Image Optimizer
  images: {
    // Désactiver l'optimisation en production car les images uploadées
    // sont dans /var/www/uploads/ qui n'est pas accessible par l'Image Optimizer
    // En développement, les images sont dans public/uploads/ donc accessibles
    unoptimized: process.env.NODE_ENV === 'production',
  },
};

export default nextConfig;
