import { fileURLToPath } from "node:url"
import { defineConfig } from "vite"

const src = fileURLToPath(new URL("../src/index.ts", import.meta.url))

// Static docs site. `base: "./"` keeps asset URLs relative so the build can be hosted under any path.
export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  base: "./",
  resolve: { alias: { "griddle-effect": src } },
  build: { outDir: "dist", emptyOutDir: true, target: "es2023" },
  server: { host: "0.0.0.0", port: 5392, strictPort: true, allowedHosts: true },
  preview: { host: "0.0.0.0", port: 5392, strictPort: true, allowedHosts: true }
})
