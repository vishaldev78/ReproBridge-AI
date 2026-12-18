import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// PREVIEW-ONLY build config (never shipped to Forge).
// Aliases @forge/bridge to a deterministic mock so the UI can be
// visually verified outside Atlassian with realistic data.
export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "@forge/bridge": fileURLToPath(new URL("./src/lib/reprobridge/client/forge-bridge-mock.ts", import.meta.url)),
    },
  },
  build: {
    outDir: "../static/reprobridge-preview",
    emptyOutDir: true,
  },
});
