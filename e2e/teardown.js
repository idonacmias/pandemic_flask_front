// Delete the throwaway database of this run (named in playwright.config.js).
import fs from "fs";
import os from "os";
import path from "path";

export default function teardown() {
  fs.rmSync(process.env.E2E_DB ?? path.join(os.tmpdir(), `pandemic-e2e-${process.pid}.db`), { force: true });
}
