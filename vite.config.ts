import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [tailwindcss(), reactRouter()],
  // The local API of scripts/core/dev.mjs.
  server: { proxy: { "/api": "http://127.0.0.1:8799" } },
  resolve: {
    tsconfigPaths: true,
  },
});
