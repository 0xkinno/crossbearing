import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  // One .env at the repository root holds the project values. It is never committed.
  envDir: "..",
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "Crossbearing",
        short_name: "Crossbearing",
        description: "Two readings of every safety label. Only the date where they cross is trusted.",
        theme_color: "#F3F1EA",
        background_color: "#F3F1EA",
        display: "standalone",
        start_url: "/voyage",
        icons: [{ src: "/mark.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
      },
      workbox: {
        // The shell has to open with no signal.
        globPatterns: ["**/*.{js,css,html,svg,woff2,woff,json}"],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallback: "/index.html",
        navigateFallbackDenylist: [/^\/probe/, /^\/eval/],
      },
    }),
  ],
  build: {
    target: "es2023",
    rollupOptions: {
      input: { main: "index.html", probe: "probe.html", eval: "eval.html" },
    },
  },
});
