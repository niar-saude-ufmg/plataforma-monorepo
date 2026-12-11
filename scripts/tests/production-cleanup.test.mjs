import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("../production-cleanup.sh", import.meta.url));

function run(mode, options = {}) {
  const dir = mkdtempSync(path.join(tmpdir(), "niar-cleanup-test-"));
  try {
    writeFileSync(path.join(dir, "df"), `#!/bin/sh
available=8000000
if [ "$MOCK_LOW" = 1 ]; then available=1000000; fi
if [ "$MOCK_RECOVER" = 1 ] && [ -f "$MOCK_LOG" ]; then available=8000000; fi
printf 'Filesystem 1024-blocks Used Available Capacity Mounted\nmock 30000000 10000000 %s 50%% /\n' "$available"
`, { mode: 0o755 });
    writeFileSync(path.join(dir, "docker"), `#!/bin/sh
echo "$*" >> "$MOCK_LOG"
if [ "$MOCK_FAIL" = 1 ]; then exit 1; fi
`, { mode: 0o755 });
    const log = path.join(dir, "calls");
    const result = spawnSync("bash", [script, mode], {
      encoding: "utf8",
      env: { ...process.env, PATH: `${dir}:${process.env.PATH}`, MOCK_LOG: log, ...options }
    });
    return { ...result, calls: existsSync(log) ? readFileSync(log, "utf8").trim().split("\n") : [] };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const stopStackCall = "compose -f docker-compose.prod.yml --env-file .env.production down --remove-orphans";
const cleanupCalls = ["image prune -af", "builder prune -af --reserved-space 2GB"];

test("does not prune when sufficient space is available", () => {
  const result = run("before");
  assert.equal(result.status, 0);
  assert.deepEqual(result.calls, []);
});

test("cleans unused resources when space is low and continues after recovery", () => {
  const result = run("before", { MOCK_LOW: "1", MOCK_RECOVER: "1" });
  assert.equal(result.status, 0);
  assert.deepEqual(result.calls, [stopStackCall, ...cleanupCalls]);
});

test("blocks build when cleanup cannot recover sufficient space", () => {
  const result = run("before", { MOCK_LOW: "1" });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Espaço insuficiente/);
  assert.deepEqual(result.calls, [stopStackCall, ...cleanupCalls]);
});

test("post-deploy cleanup only prunes unused images and build cache", () => {
  const result = run("after");
  assert.equal(result.status, 0);
  assert.deepEqual(result.calls, cleanupCalls);
});

test("post-deploy cleanup failure warns without failing a successful deploy", () => {
  const result = run("after", { MOCK_FAIL: "1" });
  assert.equal(result.status, 0);
  assert.match(result.stderr, /Aviso/);
  assert.deepEqual(result.calls, cleanupCalls);
});
