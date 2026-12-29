# Publishing for Sketch

How a new version of the plugin reaches Sketch users. Sketch has no store of its own: a release is a zipped `.sketchplugin` attached to a GitHub release of this repository, beside `appcast.json`, the [updating JSON file](https://developer.sketch.com/plugins/publish-a-plugin) that names it. The manifest's `appcast` points at `releases/latest/download/appcast.json`, so Sketch finds each release's file there without a commit. The [Sketch plugin directory](https://www.sketch.com/extensions/plugins/) lists the plugin and reads the same file.

New airlines and fixed marks need no new version: the plugin loads them from the soaring-symbols package on jsDelivr. Publish when the plugin's own code changes, or when it moves to a new release line of the package (see "Where the data comes from" in `AGENTS.md`).

## Before publishing

1. Start from an up-to-date `main` with nothing uncommitted, and run the checks:

    ```bash
    npm run typecheck && npm run lint && npm test
    ```

2. Try the UI with `npm run preview` and `dev/host.html` (see "Try the UI without Sketch" in `README.md`), in light and dark appearance.
3. Run `npm run link`, restart Sketch, and in **Plugins → Soaring Symbols** insert marks: with an artboard selected and without, at a few sizes, mono in a picked color and in the primary color. Check that a mark comes in at the chosen size.

## Release

1. Bump the version with `npm version <version> --no-git-tag-version`, which sets it in `package.json` and `package-lock.json`; the build writes it into the manifest. It is `<major>.<minor>.<patch>`, the patch one up from the last release, or `<major>.<minor>.0` for a release that moves to a new data line (see "Versions" in `AGENTS.md`).
2. Build the zip:

    ```bash
    npm run package
    ```

    It writes `dist/soaring-symbols.sketchplugin.zip` and `dist/appcast.json`, whose `downloadURL` points at the zip in the release `v<version>`.

3. Commit the version, tag it `v<version>`, push both, and create the GitHub release for the tag with both files attached and what changed in its notes:

    ```bash
    gh release create v<version> dist/soaring-symbols.sketchplugin.zip dist/appcast.json --notes "<what changed>"
    ```

    Never mark it a pre-release: `releases/latest` skips pre-releases, so Sketch would keep reading the previous `appcast.json`.

Sketch offers the update once `https://github.com/soaring-symbols/sketch/releases/latest/download/appcast.json` names the version and its zip downloads; check both before announcing it.

## The plugin directory

Once, for the first release: fork [sketchplugins/plugin-directory](https://github.com/sketchplugins/plugin-directory) and open a pull request adding the plugin to `plugins.json` (never `README.md`, which is generated), as its `CONTRIBUTING.md` says. Done in [sketchplugins/plugin-directory#1473](https://github.com/sketchplugins/plugin-directory/pull/1473), with this entry, as it was submitted:

```json
{
    "title": "Soaring Symbols",
    "description": "Search airlines and alliances by name or code and insert their logos, icons and tails as vector layers, with monochrome marks in any color.",
    "name": "sketch",
    "owner": "soaring-symbols",
    "version": "0.6.0",
    "appcast": "https://github.com/soaring-symbols/sketch/releases/latest/download/appcast.json",
    "homepage": "https://github.com/soaring-symbols/sketch",
    "author": "Anh Thang Bui",
    "lastUpdated": "2026-12-03 15:40:31 UTC"
}
```

`name` and `owner` are this repository's; `homepage` its page, as most entries link theirs. The directory page shows the `owner`'s GitHub avatar beside the plugin, so the entry needs no `icon`. `version` and `lastUpdated` were the first release's, its version and when GitHub published it; the description gives no airline count, which would go stale. The entry goes at the end of the file, indented as the file is.

Later releases need no pull request and no change here: Sketch reads each new version from the appcast, and the directory's own workflow refreshes `lastUpdated` from this repository's last push (the reason `name` must stay the repository's). The entry's `version` keeps the first release's, as the directory never updates it; leave it.

## After publishing

- If the update brings a change users notice, add a `## <date>` section for it to `content/changelog/sketch.md` in soaring-symbols/website, dated the day users could have it (`content/changelog/README.md` there says how).
