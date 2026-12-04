import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

// Her derlemenin kimliği: açık kalan eski sekmeler bunu version.json ile karşılaştırıp kendini yeniler
const BUILD_ID = String(Date.now());
const versionFile = (): Plugin => ({
  name: "version-file",
  apply: "build",
  generateBundle() {
    this.emitFile({ type: "asset", fileName: "version.json", source: JSON.stringify({ build: BUILD_ID }) });
  },
});

// GitHub Pages: https://bahaacelik1.github.io/frekans/
export default defineConfig({
  plugins: [react(), versionFile()],
  base: "./",
  define: { __BUILD_ID__: JSON.stringify(BUILD_ID) },
  server: { host: true, port: 5173 },
  build: { chunkSizeWarningLimit: 1500 },
});
