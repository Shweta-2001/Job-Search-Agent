import { defineConfig } from "vite";

// JSX is compiled by Vite's built-in esbuild (no Babel / React plugin needed).
// `npm run dev` proxies API calls to the Python backend (python app.py).
export default defineConfig({
  esbuild: { jsx: "automatic" },
  server: {
    proxy: { "/api": "http://127.0.0.1:8000" },
  },
});
