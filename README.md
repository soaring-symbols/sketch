# Soaring Symbols for Sketch

A Sketch plugin to search airlines by name, IATA or ICAO code and insert their [Soaring Symbols](https://github.com/soaring-symbols/soaring-symbols) logos, icons and tails into your designs, along with the marks of airline alliances.

Install it from its [GitHub release](#install), then open it from **Plugins → Soaring Symbols → Open Soaring Symbols** (⌃⌥⌘A). The panel floats beside the canvas.

- Search 180+ airlines by name, other names they go by (SWISS), IATA or ICAO code, callsign or slug, and alliances (oneworld, SkyTeam, Star Alliance) by name. Cargo airlines are marked "Cargo", and searching "cargo" lists them.
- Insert a mark by clicking it. With a single artboard or symbol selected, it goes inside, centered; otherwise in the middle of the canvas.
- Pick the size of inserted marks (16 to 256 px) and the color of monochrome marks, or use the airline's primary color. Both are remembered.
- Each mark type gets a row with its color, mono and dark-background versions in columns; the dark one is shown on a dark preview.
- Marks come in as editable vector groups, named after the airline (e.g. "Vietnam Airlines icon (mono)").
- Airlines that changed their logo also list their earlier marks, under the years each was used.
- The panel follows macOS's light and dark appearance.

## Install

It needs Sketch 97 or newer, on macOS. The plugin is waiting to be listed in the [Sketch plugin directory](https://www.sketch.com/extensions/plugins/) ([sketchplugins/plugin-directory#1473](https://github.com/sketchplugins/plugin-directory/pull/1473)), which only lists it: it installs from its GitHub release either way.

1. Download [`soaring-symbols.sketchplugin.zip`](https://github.com/soaring-symbols/sketch/releases/latest/download/soaring-symbols.sketchplugin.zip) from the [latest release](https://github.com/soaring-symbols/sketch/releases/latest).
2. Unzip it, if your browser hasn't already, and double-click `soaring-symbols.sketchplugin`. Sketch installs it.
3. If Sketch doesn't install it, copy it in yourself: in Finder, choose **Go → Go to Folder** (⇧⌘G), paste this folder and move `soaring-symbols.sketchplugin` into it. Restart Sketch if **Plugins** doesn't list it yet.

    ```text
    ~/Library/Application Support/com.bohemiancoding.sketch3/Plugins
    ```

4. Open it from **Plugins → Soaring Symbols → Open Soaring Symbols** (⌃⌥⌘A).

Sketch checks for new versions and offers them in **Settings → Plugins**, so later releases need no download. To remove the plugin, uninstall it there.

## Development

To build it from source instead: Node 22.18 or newer, and Sketch on macOS.

```bash
npm install
npm run link
```

`npm run link` builds `dist/soaring-symbols.sketchplugin` and symlinks it into Sketch's Plugins folder (`~/Library/Application Support/com.bohemiancoding.sketch3/Plugins`), so later builds (`npm run build`, or `npm run watch`) reach Sketch without linking again. Sketch reloads a plugin's script each time a command runs; after a manifest change, restart Sketch.

If a command does nothing, read `~/Library/Logs/com.bohemiancoding.sketch3/Plugin Log.log`, where Sketch writes the script's errors. The panel is a web view: with **Develop** turned on in Safari's settings, inspect it from **Safari → Develop → _your Mac_ → Soaring Symbols**.

### Try the UI without Sketch

```bash
npm run preview
```

This builds the plugin and serves the repository at `http://localhost:4176`. Open `http://localhost:4176/dev/host.html`, a stand-in for Sketch that loads the panel in a 360 × 560 frame, sends it the settings the plugin starts with and logs every message the UI sends, such as the mark a click would insert. Inserting needs Sketch itself.

| Command             | What it does                                                       |
| :------------------ | :----------------------------------------------------------------- |
| `npm run build`     | Build `dist/soaring-symbols.sketchplugin` with esbuild.            |
| `npm run watch`     | Rebuild on every change.                                           |
| `npm run link`      | Build, then symlink the plugin into Sketch's Plugins folder.       |
| `npm run package`   | Build, then zip the plugin for a release.                          |
| `npm run preview`   | Build, then serve the repository to try the UI in `dev/host.html`. |
| `npm run typecheck` | Type-check with TypeScript.                                        |
| `npm run lint`      | ESLint and Prettier.                                               |
| `npm test`          | Unit tests for the helpers in `src/data.ts` (Node test runner).    |

## Publishing

How to release a new version, and how the plugin is listed in the Sketch plugin directory, is in [`store/PUBLISHING.md`](store/PUBLISHING.md).

## License

The plugin's code is [MIT](LICENSE). The airline marks are trademarks of their owners; read the package's [Disclaimer](https://github.com/soaring-symbols/soaring-symbols/blob/main/DISCLAIMER.md) before using them.
