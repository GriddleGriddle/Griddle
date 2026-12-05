import { fileURLToPath } from "node:url"
import { defineConfig } from "vite"

const src = fileURLToPath(new URL("./src/index.ts", import.meta.url))

export default defineConfig({
  resolve: { alias: { "griddle-effect": src } },
  server: { host: "0.0.0.0", port: 5391, strictPort: true, allowedHosts: true }
})
