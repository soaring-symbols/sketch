# AGENTS.md

Instructions for AI coding agents working on the Soaring Symbols Sketch plugin. Human-facing docs live in `README.md`.

## Project

A Sketch plugin that searches the [Soaring Symbols](https://github.com/soaring-symbols/soaring-symbols) airlines and alliances and inserts their logos, icons and tails as vector groups. It is a port of the Figma plugin ([soaring-symbols/figma](https://github.com/soaring-symbols/figma)): the UI, `src/data.ts` and its tests are the same code, and a change to them there usually belongs here too.

- `src/manifest.json` — the plugin manifest; the build adds `version` from `package.json`. Never change `identifier` (`org.soaringsymbols.sketch`): Sketch would take it as another plugin. `appcast` points at `appcast.json` in the latest GitHub release, the updating JSON file Sketch reads for updates; `compatibleVersion` is `97`, the first Sketch that reads that format.
- `src/main.ts` — the plugin script, which owns the document: `onRun` opens the panel (a `sketch-module-web-view` `BrowserWindow` loading `ui.html`, or brings the open one to the front), inserts a mark (into the single selected artboard or symbol, centered, else at the middle of the visible canvas) and keeps the settings with `sketch/settings`; `onShutdown` closes the panel.
- `src/ui.ts` + `src/ui.html` — the panel: the list and search (alliances with marks first, then airlines), the marks of an airline or alliance (a row per mark type, a column per file: color, mono, dark background), the size and the mono color (a picker, and the primary color in one click), and a footer whose tip changes with the view. It fetches everything; the plugin script never touches the network. Its colors are CSS variables that follow `prefers-color-scheme`.
- `src/data.ts` — pure helpers shared by the UI and the tests: data URLs (`DATA_LINE`), search ranking (`searchAirlines`, `searchAlliances`), asset tiles for an airline or an alliance (`MarkOwner`; `isAirline` tells them apart), earlier marks (`earlierMarks`), tinting mono SVGs (`tintSvg`) and sizing them (`sizeSvg`).
- `src/messages.ts` — the messages between the UI and the plugin script, the default settings and the panel's identifier.
- `src/sketch.d.ts` — types for the parts of Sketch's API `main.ts` uses.
- `scripts/build.js` — esbuild: builds `dist/soaring-symbols.sketchplugin` (`Contents/Sketch/manifest.json` and `main.js`, `Contents/Resources/ui.html` with the bundled `ui.ts` inlined, and `icon.png`); `--zip` packs it for a release and writes `dist/appcast.json` (`versionID`, and a `downloadURL` to the zip in the release `v<version>`).
- `dev/host.html` — a stand-in for Sketch, to try the UI in a browser (see Gotchas).
- `test/` — unit tests for `src/data.ts`, run by Node's test runner with type stripping.
- `store/` — `PUBLISHING.md` (how to release, and the plugin directory entry) and `icon.png` (the manifest's icon, 256 × 256), copied from `exports/sketch/` in [soaring-symbols/brand](https://github.com/soaring-symbols/brand), where it is rendered; change it there first.

### Where the data comes from

As in the Figma plugin: the UI loads `airlines.json`, `alliances.json` and the SVGs from the published `soaring-symbols` npm package through jsDelivr, pinned to one release line (`DATA_LINE`, `"0.<minor>"`, in `src/data.ts`), from the exact release the line points at (`RESOLVE_URL`, `setDataVersion`), and falls back to the bundled `soaring-symbols` dependency when the list can't be loaded. Unlike Figma, Sketch puts no limit on the domains the panel may load from.

When the library releases a new minor line, update the plugin in one change: set `DATA_LINE`, move the `soaring-symbols` dependency to the line (`npm install soaring-symbols@^0.<minor>.0`), adapt the code, and release it as `0.<minor>.0`.

### Versions

The plugin's version (`version` in `package.json`, which the build writes into the manifest) is `0.<minor>.<patch>`: `0.<minor>` is the release line it reads (`DATA_LINE`), and `<patch>` counts the plugin's own releases on that line, starting at `0`. Any change to the plugin, a fix, a feature or a new look, bumps the patch (`0.6.0` → `0.6.1`); moving to a new line resets it (`0.6.3` → `0.7.0`). New airlines and fixed marks need no release, as the plugin loads them from jsDelivr. The release notes say whether a release fixes or adds something, since the number doesn't. Sketch offers an update only for a higher version than the one installed, so versions only go up.

## Commands

| Command             | What it does                                                                               |
| :------------------ | :----------------------------------------------------------------------------------------- |
| `npm run build`     | Build `dist/soaring-symbols.sketchplugin` (`dist/` is git-ignored).                        |
| `npm run watch`     | Rebuild on change.                                                                         |
| `npm run link`      | Build, then symlink the plugin into Sketch's Plugins folder.                               |
| `npm run package`   | Build, then zip the plugin into `dist/soaring-symbols.sketchplugin.zip` (macOS `ditto`).   |
| `npm run preview`   | Build, then serve the repository at `http://localhost:4176` (esbuild) for `dev/host.html`. |
| `npm run typecheck` | `tsc --noEmit`.                                                                            |
| `npm run lint`      | ESLint, then Prettier in check mode.                                                       |
| `npm run format`    | Prettier.                                                                                  |
| `npm test`          | `node --test` on `test/**/*.test.ts` (Node 22.18+).                                        |

Dependencies are tracked in `package-lock.json`; use npm (`bun.lock` is git-ignored). TypeScript is not listed: npm installs it as a peer of `typescript-eslint`, whose range decides the version `tsc` runs.

## Gotchas

- `main.js` runs in Sketch's JavaScriptCore, not Node: `require` gives Sketch's own modules (`sketch`, `sketch/*`, and core modules such as `events`, which `sketch-module-web-view` uses), so the build leaves those out of the bundle. The build's footer puts `onRun` and `onShutdown` on the script's `this`, from the bundle's exports.
- A command with a `handlers` object takes its run handler from `handlers.run`; Sketch then ignores `handler`, and says the script "does not declare a run handler".
- Sketch fails to parse the readable bundle (`sketch-module-web-view`'s comments seem to trip it), so `main.js` is minified even by `npm run watch`.
- Never call `getWebview()` from `sketch-module-web-view/remote`, nor `BrowserWindow.fromId()`, on an open panel: they register the web view's message handler again, which throws. `main.ts` finds the open panel's `NSPanel` in the main thread's `threadDictionary` instead.
- A script that throws or fails to parse logs to `~/Library/Logs/com.bohemiancoding.sketch3/Plugin Log.log`, and its menu command does nothing. `sketchtool run dist/soaring-symbols.sketchplugin open` (sketchtool is in `Sketch.app/Contents/Resources/sketchtool/bin/`) runs the command in the open Sketch from a terminal.
- In the panel, `sketch-module-web-view` replaces `window.postMessage` with `postMessage(eventName, ...args)`, which emits that event on `webContents` and resolves with an array of what the listeners returned. `ui.ts` (`send`) uses it when the bridge (`webkit.messageHandlers.__skpm_sketchBridge`) is there, and otherwise posts `{ pluginMessage }` to its parent, for the dev host. The UI asks for the settings with `ready`; the dev host answers with an `init` message instead.
- Mono SVGs are drawn in `currentColor`, so the UI replaces it with the chosen color (`tintSvg`). The SVGs have only a viewBox; the UI adds a `width` and `height` of the chosen size (`sizeSvg`) so Sketch imports them at that size. Should an import come in at another size, `main.ts` scales it with the native `multiplyBy`, which is what Layer → Transform → Scale does.
- There is no drag and drop: Sketch has no way to take a drop from a plugin's web view.
- In the UI, a key handler that moves focus to a button must `preventDefault()`, or the same key press clicks that button.
- The size and mono color row (`#controls`) moves into the detail view's marks while an airline is shown; `ui.ts` keeps references to it and its parts, so never look them up by id after the first airline.
- The plugin script can only be tried inside Sketch. The UI can be checked in a browser with `npm run preview` and `/dev/host.html`; it follows the browser's light or dark appearance.

## Conventions

- Prettier (4 spaces, single quotes, no semicolons, trailing commas, width 80) and ESLint with `typescript-eslint`, including a blank line before `return`, as in the library repo.
- Commits follow Conventional Commits, e.g. `feat: add a tail filter`, `fix: keep mono color on reopen`.
