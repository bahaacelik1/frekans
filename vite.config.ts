import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// GitHub Pages: https://bahaacelik1.github.io/frekans/
export default defineConfig({
  plugins: [react()],
  base: "./",
  server: { host: true, port: 5173 },
  build: { chunkSizeWarningLimit: 1500 },
});
