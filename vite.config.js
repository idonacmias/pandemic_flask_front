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
  preview: { port: 8000, strictPort: true },
  build: { outDir: "build" },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/setupTests.js"],
    include: ["src/**/*.test.{js,jsx}"],
  },
});
