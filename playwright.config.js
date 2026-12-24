// End-to-end tests: the real backend and the built frontend, driven in a
// browser. `npm run e2e` starts both on their own ports with a throwaway
// database, so they never touch a running dev server or the real games.
//
//   BACKEND_DIR   where the backend repo is (default ../back)
//   E2E_CHROME=1  use the installed Google Chrome instead of Playwright's
//   E2E_PROD=1    as in production (npm run e2e:prod, like the Dockerfile):
//                 one gunicorn server, the built pages at / and the backend at /api
//   E2E_DATABASE_URL  another database for the backend, e.g. an empty
//                 PostgreSQL one (default: a throwaway SQLite file)
import { defineConfig, devices } from "@playwright/test";
import os from "os";
import path from "path";

const BACK_PORT = 5099, FRONT_PORT = 4199;
const backendDir = path.resolve(process.env.BACKEND_DIR ?? "../back");
// E2E_DB: set here, in the runner, so the test workers (other processes) know it too
const db = (process.env.E2E_DB ??= path.join(os.tmpdir(), `pandemic-e2e-${process.pid}.db`));
const backendLog = path.resolve("e2e-backend.log");     // the backend's output, for when a test fails
const PROD = !!process.env.E2E_PROD;
const build = path.resolve("e2e-build");
const backendEnv = {
  DATABASE_URL: process.env.E2E_DATABASE_URL || `sqlite:///${db}`,
  MAIL_MODE: "test",                  // emails go to the log, whatever back/.env says
  PLAYERS_PER_ADDRESS: "30",          // all the test's players are on this computer
  NEW_PLAYERS_PER_HOUR: "1000", ROOMS_PER_HOUR: "1000",
  PYTHONUNBUFFERED: "1",              // its log is read by the tests (the emails' links)
  ...(process.env.E2E_SIM ? { GUEST_GRACE: "3" } : {}),   // e2e/names-sim.spec.js: gone for good after 3 s
};
const backend = {
  command: `uv run python -c "from app import app, socketio; socketio.run(app, host='127.0.0.1', port=${BACK_PORT}, allow_unsafe_werkzeug=True)" > "${backendLog}" 2>&1`,
  cwd: backendDir,
  url: `http://127.0.0.1:${BACK_PORT}/lobbies`,
  env: { ...backendEnv, FRONTEND_ORIGINS: `http://localhost:${FRONT_PORT}` },
  reuseExistingServer: false,
  timeout: 120_000,
};
const frontend = {
  command: `npx vite build --outDir e2e-build --emptyOutDir && npx vite preview --outDir e2e-build --port ${FRONT_PORT} --strictPort`,
  url: `http://localhost:${FRONT_PORT}`,
  env: { VITE_SERVER_URL: `http://localhost:${BACK_PORT}` },
  reuseExistingServer: false,
  timeout: 120_000,
};
// production: build the pages for /api, then one server for everything
const single = {
  command: `npx vite build --outDir "${build}" --emptyOutDir && cd "${backendDir}" && uv run gunicorn -c gunicorn.conf.py app:app > "${backendLog}" 2>&1`,
  url: `http://127.0.0.1:${BACK_PORT}/api/lobbies`,
  env: { ...backendEnv, VITE_SERVER_URL: "/api", STATIC_DIR: build, PORT: String(BACK_PORT), TRUST_PROXY: "1",
         FRONTEND_ORIGINS: `http://localhost:${BACK_PORT}` },
  reuseExistingServer: false,
  timeout: 120_000,
};

export default defineConfig({
  testDir: "e2e",
  globalTeardown: "./e2e/teardown.js",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,               // (every test has its own players and rooms)
  workers: process.env.CI ? 1 : 3,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PROD ? BACK_PORT : FRONT_PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    ...devices["Desktop Chrome"],
    viewport: { width: 1400, height: 860 },
    ...(process.env.E2E_CHROME ? { channel: "chrome" } : {}),
  },
  webServer: PROD ? [single] : [backend, frontend],
});
