// Ref reads can be frequent. Only walk each checkout once, even when several
// spaces use different subfolders of it. Linked worktrees have distinct roots.
export class DirtyChecks {
  entries = new Map();
  running = 0;

  request(on, top) {
    const key = JSON.stringify([on, top]);
    const item = this.entries.get(key) ?? { on, top, dirty: null, earliest: 0 };
    item.requested = true;
    this.entries.set(key, item);
    return item;
  }

  tick(now, live, active, folded, exec, cx) {
    for (const [key, item] of this.entries) {
      if (!live.has(item)) {
        this.entries.delete(key);
        continue;
      }
      if (this.running >= 2 || item.pending || now < item.earliest || folded.has(item.on)) continue;
      if (!item.requested && !(active && now >= item.poll)) continue;
      item.requested = false;
      item.pending = true;
      this.running++;
      cx.spawn(async cx => {
        const dirty = await probeDirty(exec, item.top, item.on);
        const end = Date.now();
        this.running--;
        item.pending = false;
        // Coalesce bursts, including events that came in while Git was busy.
        item.earliest = end + Math.max(2000, (end - now) * 5);
        item.poll = end + Math.max(20000, (end - now) * 50);
        if (item.dirty !== dirty) {
          item.dirty = dirty;
          cx.notify();
        }
      });
    }
  }
}

export async function probeDirty(exec, cwd, on) {
  if (!cwd) return null;
  try {
    const { code, stdout } = await exec("git", [
      "--no-optional-locks", "status", "--porcelain=v1", "--no-renames",
      "--untracked-files=normal", "--ignore-submodules=none",
    ], { cwd, on, timeout: 5000 });
    if (code !== 0 || typeof stdout !== "string") return null;
    return stdout.length > 0;
  } catch {
    // Herdr rejects on timeout, launch failure, or output over its cap.
    return null;
  }
}
