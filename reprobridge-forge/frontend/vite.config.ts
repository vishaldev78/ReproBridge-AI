import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// ReproBridge AI — Custom UI build for Atlassian Forge.
// Output lands in ../static/reprobridge-ui (the path declared by
// manifest.yml resource `reprobridge-ui`). Forge serves this bundle
// from its own CDN inside a sandboxed iframe, so asset URLs must be
// RELATIVE (base: "./") and there is no dev server: `vite build` only.
export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  build: {
    outDir: "../static/reprobridge-ui",
    emptyOutDir: true,
  },
});
