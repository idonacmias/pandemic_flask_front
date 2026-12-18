import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// npm start: dev server on http://localhost:8000; npm run build -> build/
// npm test: Vitest (jsdom), the same tests the app had under Jest.
export default defineConfig({
  plugins: [react()],
  // VITE_SERVER_URL picks the backend; REACT_APP_SERVER_URL (the old
  // Create React App name) still works.
  envPrefix: ["VITE_", "REACT_APP_"],
  server: { port: 8000, strictPort: true },
  preview: {
    port: 8000, strictPort: true,
    // E2E_PROD (npm run e2e:prod): /api/* goes to the backend, like deploy/Caddyfile
    ...(process.env.API_PROXY ? { proxy: { "/api": {
      target: process.env.API_PROXY, ws: true, xfwd: true, rewrite: (p) => p.replace(/^\/api/, ""),
      configure: (proxy) => proxy.on("error", () => {}),    // a socket closing mid-write: not worth a line
    } } } : {}),
  },
  build: { outDir: "build" },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/setupTests.js"],
    include: ["src/**/*.test.{js,jsx}"],
  },
});
