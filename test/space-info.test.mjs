import assert from "node:assert/strict";
import test from "node:test";
import { spaceInfo } from "../mods/quiet-spaces/space-info.js";

test("one working pane wins even in a blocked split or behind an unread tab", () => {
  const spaces = [
    { id: "a", status: "blocked", tabs: [{ id: "1", status: "blocked" }] },
    { id: "b", status: "done", tabs: [{ id: "2" }, { id: "3" }] },
    { id: "remote/a", status: "blocked", tabs: [{ id: "remote/1" }] },
  ];
  const panes = [
    { tab: "1", status: "blocked" },
    { tab: "1", status: "working" },
    { tab: "2", status: "working" },
    { tab: "3", status: "done" },
    { tab: "remote/1", status: "blocked" },
  ];
  const { statusBySpace } = spaceInfo(spaces, panes);
  assert.equal(statusBySpace.get("a"), "working");
  assert.equal(statusBySpace.get("b"), "working");
  assert.equal(statusBySpace.get("remote/a"), "blocked");
});

test("only the last worker stopping reveals Herdr's current Space status", () => {
  const space = { id: "a", status: "blocked", tabs: [{ id: "1" }] };
  const panes = ["working", "working", "blocked"].map(status => ({ tab: "1", status }));
  const status = () => spaceInfo([space], panes).statusBySpace.get("a");
  panes[0].status = "done";
  assert.equal(status(), "working");
  panes[1].status = "idle";
  assert.equal(status(), "blocked");
  for (const fallback of ["done", "idle", null]) {
    space.status = fallback;
    panes.length = 0;
    if (fallback) panes.push({ tab: "1", status: fallback });
    assert.equal(status(), fallback);
  }
});
