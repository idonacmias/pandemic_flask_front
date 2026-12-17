// Delete the throwaway database of this run (playwright.config.js names it
// after the runner's process id; the teardown runs in that same process).
import fs from "fs";
import os from "os";
import path from "path";

export default function teardown() {
  fs.rmSync(path.join(os.tmpdir(), `pandemic-e2e-${process.pid}.db`), { force: true });
}
