import { fileURLToPath } from "node:url"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [react(), tailwindcss()],
  clearScreen: false,
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  server: { port: 5190, strictPort: true, watch: { ignored: ["**/src-tauri/**"] } },
  build: {
    target: "es2023",
    rollupOptions: { input: { widget: "index.html", app: "app.html", play: "play.html", remind: "remind.html" } },
  },
})
