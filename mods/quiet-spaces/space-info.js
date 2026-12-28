export function spaceInfo(sp, ps) {
  const spaceByTab = new Map();
  const cwdBySpace = new Map();
  const statusBySpace = new Map();
  for (const s of sp) {
    statusBySpace.set(s.id, s.status);
    for (const tab of s.tabs ?? []) spaceByTab.set(tab.id, s.id);
  }
  // Pane order decides the first live folder, even for a space with multiple tabs.
  for (const pane of ps) {
    const id = spaceByTab.get(pane.tab);
    if (!id) continue;
    // Herdr's Space and tab statuses can both hide work behind a question or unread result.
    if (pane.status === "working") statusBySpace.set(id, "working");
    if (pane.cwd && !cwdBySpace.has(id)) cwdBySpace.set(id, pane.cwd);
  }
  const locations = sp.map(s => {
    const machine = s.machine ?? null;
    const cwd = cwdBySpace.get(s.id) ?? s.folder;
    return { machine, cwd, key: JSON.stringify([machine, cwd]) };
  });
  return { spaceByTab, locations, statusBySpace };
}
