import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { DirtyChecks, probeDirty } from "../mods/quiet-spaces/dirty.js";

function exec(command, args, { cwd, timeout }) {
  const { status, stdout, stderr, error } = spawnSync(command, args, {
    cwd, timeout, encoding: "utf8", env: { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" },
  });
  if (error) throw error;
  return { code: status, stdout, stderr };
}

test("whole worktree from a subdirectory, including conflicts", async t => {
  const cwd = mkdtempSync(join(tmpdir(), "dirty probe-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const sub = join(cwd, "sub");
  mkdirSync(sub);
  const probe = () => probeDirty(exec, sub, null);
  const write = (file, text) => writeFileSync(join(cwd, file), text);
  function git(...args) {
    const result = exec("git", args, { cwd });
    assert.equal(result.code, 0, result.stderr);
  }
  assert.equal(await probe(), null);
  git("init", "-b", "main");
  git("config", "user.name", "Test");
  git("config", "user.email", "test@example.org");
  git("config", "status.showUntrackedFiles", "no");
  write(".git/info/exclude", "ignored\n");
  write("ignored", "skip");
  assert.equal(await probe(), false);
  write("file", "base\n");
  assert.equal(await probe(), true);
  git("add", "file");
  assert.equal(await probe(), true);
  git("commit", "-m", "base");
  assert.equal(await probe(), false);
  git("switch", "-c", "side");
  write("file", "side\n");
  assert.equal(await probe(), true);
  git("commit", "-am", "side");
  git("switch", "main");
  write("file", "main\n");
  git("commit", "-am", "main");
  assert.equal(exec("git", ["merge", "side"], { cwd }).code, 1);
  assert.equal(await probe(), true);
});

test("checks share a checkout, not a machine or linked worktree, and coalesce bursts", async () => {
  const checks = new DirtyChecks();
  const local = checks.request(null, "/work");
  assert.equal(checks.request(null, "/work"), local);
  const linked = checks.request(null, "/other");
  const remote = checks.request("remote", "/work");
  const live = new Set([local, linked, remote]);
  const pending = [];
  const cx = { spawn: f => pending.push(f(cx)), notify() {} };
  const exec = async (_cmd, _args, { cwd, on }) => ({ code: 0, stdout: !on && cwd === "/work" ? " M file" : "" });
  const tick = (now = Date.now(), active = false) => checks.tick(now, live, active, new Set(), exec, cx);
  tick();
  tick();
  assert.equal(pending.length, 2);
  checks.request(null, "/work"); // A command finished during the first scan.
  await Promise.all(pending);
  tick();
  await Promise.all(pending);
  assert.equal(pending.length, 3);
  assert.deepEqual([local.dirty, linked.dirty, remote.dirty], [true, false, false]);
  tick(local.earliest);
  assert.equal(pending.length, 4);
  await Promise.all(pending);
  live.delete(remote);
  tick(Date.now() + 60000);
  assert.equal(checks.entries.size, 2);
  assert.equal(pending.length, 4);
  tick(Date.now() + 60000, true);
  assert.equal(pending.length, 6);
  await Promise.all(pending);
});

test("remote routing and unavailable results", async () => {
  const cwd = "/a b; c";
  const remote = async (command, args, options) => {
    assert.equal(command, "git");
    assert.ok(args.includes("--no-optional-locks"));
    assert.equal(options.cwd, cwd);
    assert.equal(options.on, "host");
    return { code: 0, stdout: " M file\n" };
  };
  assert.equal(await probeDirty(remote, cwd, "host"), true);
  assert.equal(await probeDirty(remote, "", "host"), null);
  assert.equal(await probeDirty(() => ({ code: 1, stdout: "partial" }), cwd, null), null);
  assert.equal(await probeDirty(() => Promise.reject(new Error("output limit")), cwd, null), null);
});
