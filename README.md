# Quiet Spaces

A one-line Spaces sidebar for [Herdr App](https://github.com/herdrdev/herdr-app). See where to go next without turning the sidebar into a second Agents list.

![Dark sidebar: Studio needs input, Login is working, API has an unread result](docs/dark.png) ![Light sidebar with the same six example spaces](docs/light.png)

These are screenshots of Herdr App with example Git checkouts and simulated agent reports. The sidebar is 268 px wide.

## Reading a row

- **Left:** `!` needs you, a solid dot means an agent finished while you were away, a spinner means working. A muted ring means agents are present and all are idle. Spaces without agents stay blank. Herdr chooses one mark across **all tabs and panes**, in that priority order. The dot means *an unseen result*, not *everyone finished*. Reading that result may reveal a still-working agent. The rail uses the same marks next to Space numbers.
- **Middle:** the Space name, including any emoji you chose. Worktrees are indented under their checkout. Click to switch, drag to reorder, right-click for Herdr's usual menu. The Color item still affects other views such as the picker, not this list.
- **Right:** branch, `*` for uncommitted changes, and `↑`/`↓` for commits ahead of/behind the locally known upstream. `master` and branches that repeat the Space name are omitted; their marks and counts are not. `main` is shown. No fetches.

The Agents panel, tab bar, machine controls and keyboard shortcuts remain Herdr's. Quiet Spaces uses the built-in Space status, not terminal output or a second agent detector. A program must report that it's waiting for input; background helpers without panes do not independently change the Space mark.

## Try it

Tested with Herdr App **0.1.21**, including Windows with remote WSL Spaces. Run these steps on the computer showing the **window**, not on the remote machine running your agent. You need Git on each machine where you want Git information.

1. With Herdr App running, clone this repository. Copy **`mods/quiet-spaces`** into the app's `mods` directory. The default app home is `~/.config/herdr-app` (`%USERPROFILE%\.config\herdr-app` on Windows). Use your actual app home if you set `HERDR_APP_HOME` or `XDG_CONFIG_HOME`.

   ```sh
   git clone https://github.com/ZDreamer2/herdr-quiet-spaces.git
   cd herdr-quiet-spaces
   cp -R mods/quiet-spaces ~/.config/herdr-app/mods/
   herdr-app check ~/.config/herdr-app/mods/quiet-spaces
   ```

2. Duplicate the stock `main` layout. This switches to the copy and keeps your saved sizes and options. Skip this step if you already have a personal layout you want to edit.

   ```sh
   herdr-app do layout.clone --name main --as quiet-spaces
   ```

3. In `layouts/quiet-spaces.json` under the app home, find the block with **`"id": "spaces"`**. Replace only that block's `content` value:

   ```json
   "content": { "mod": "quiet-spaces" }
   ```

   Leave `sidebar-top`, `agents` and `sidebar-footer` alone. Optionally delete `options.space_marks` from the copy; Quiet Spaces ignores it. The window reloads automatically. `herdr-app status` should report `"errors": []`.

**Undo:** `herdr-app do layout.switch --name main`. Once you're back on the original layout, you can delete the copy and `mods/quiet-spaces`. To update, pull this repository and replace the mod files. Don't edit Herdr's shipped layouts or mods.

## Git refresh

As in Herdr's default sidebar, Git follows the first live terminal folder in the Space, falling back to the Space folder. It isn't a summary of every repository open in every tab. Ref changes, returning machines and the end of commands or agent turns trigger refreshes. External worktree edits may take a little longer: while focused, the window rechecks about every 20 seconds, backing off on slow repositories.

The dirty check includes staged, unstaged, conflicted and non-ignored untracked files. It runs `git --no-optional-locks status` on the owning machine, with a five-second timeout, at most two scans at once and one cache entry per checkout per machine. Failed checks don't display `*`; an empty row isn't a guarantee that it's safe to discard changes.

## Development

```sh
node --test test/*.test.mjs   # Node 22.19+ and Git, no npm install
herdr-app check mods/quiet-spaces
```

In both the sidebar and rail, check that a single agent’s solid dot becomes a ring when you read its result and disappears when you close the agent. Also try a Space with one working tab and one unseen result: the dot should turn back into a spinner when you read the result. Check a linked worktree separately from its parent and a dirty `master` with upstream counts. The native checker does not exercise deferred Git results or actual layout.

## License

[Apache-2.0](LICENSE). `main.js` and `spaces.js` adapt [Herdr App v0.1.21's sheet-side](https://github.com/herdrdev/herdr-app/tree/v0.1.21/defaults/mods/sheet-side). This is an independent mod. It uses the stock `sheet-side` menu, `workspace-chrome` assets and `worktree` dialog; upstream changes to these interfaces may require an update.
