import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  resolve: { dedupe: ["react", "react-dom"] },
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "Trick Tac Toe",
        short_name: "Trick Tac Toe",
        description: "Strategy, puzzles and party games for up to six players.",
        theme_color: "#faf6e9",
        background_color: "#faf6e9",
        display: "standalone",
        icons: [192, 512].map((n) => ({
          src: `/icon-${n}.png`,
          sizes: `${n}x${n}`,
          type: "image/png",
        })),
      },
      workbox: { globPatterns: ["**/*.{js,css,html,woff2,svg,png}"] },
    }),
  ],
});
