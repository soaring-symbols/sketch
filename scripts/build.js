// Builds the plugin bundle into dist/soaring-symbols.sketchplugin:
// Contents/Sketch holds manifest.json (version from package.json) and
// main.js (src/main.ts), Contents/Resources holds ui.html (the bundled ui.ts
// inlined) and the icon. With --zip, also packs it into
// dist/soaring-symbols.sketchplugin.zip for a release, with dist/appcast.json,
// the updating JSON file Sketch reads (the manifest's appcast), naming it.
import { execFileSync } from 'node:child_process'
import {
    copyFile,
    mkdir,
    readFile,
    rm,
    stat,
    writeFile,
} from 'node:fs/promises'
import * as esbuild from 'esbuild'

const watch = process.argv.includes('--watch')
const zip = process.argv.includes('--zip')
const PLUGIN = 'soaring-symbols.sketchplugin'
const BUNDLE = `dist/${PLUGIN}`
const SKETCH = `${BUNDLE}/Contents/Sketch`
const RESOURCES = `${BUNDLE}/Contents/Resources`
const RELEASES = 'https://github.com/soaring-symbols/sketch/releases'

const shared = { bundle: true, minify: !watch, logLevel: 'info' }

const writeManifest = async () => {
    const { version } = JSON.parse(await readFile('package.json', 'utf8'))
    const manifest = JSON.parse(await readFile('src/manifest.json', 'utf8'))
    await mkdir(SKETCH, { recursive: true })
    await writeFile(
        `${SKETCH}/manifest.json`,
        `${JSON.stringify({ ...manifest, version }, null, 4)}\n`,
    )
    await mkdir(RESOURCES, { recursive: true })
    await copyFile('store/icon.png', `${RESOURCES}/icon.png`)
}

const inlineUI = {
    name: 'inline-ui',
    setup(build) {
        build.onEnd(async (result) => {
            if (result.errors.length) return
            const [script] = result.outputFiles
            const html = await readFile('src/ui.html', 'utf8')
            const placeholder = /<script>[\s\S]*?<\/script>/
            if (!placeholder.test(html)) {
                throw new Error('src/ui.html has no <script> placeholder')
            }
            // A function replacement, so "$&" and the like in the bundle stay
            // as they are; "</script" inside it must not close the tag
            const code = script.text.replaceAll('</script', '<\\/script')
            await mkdir(RESOURCES, { recursive: true })
            await writeFile(
                `${RESOURCES}/ui.html`,
                html.replace(placeholder, () => `<script>${code}</script>`),
            )
        })
    },
}

// The updating JSON file for the release: the manifest's appcast is
// releases/latest/download/appcast.json, so each release carries its own,
// pointing at the zip attached beside it. Sketch needs only versionID and
// downloadURL; the size and date are what its docs show
const writeAppcast = async () => {
    const { version } = JSON.parse(await readFile('package.json', 'utf8'))
    const { size } = await stat(`${BUNDLE}.zip`)
    const appcast = {
        itemName: 'Soaring Symbols',
        versionID: version,
        downloadURL: `${RELEASES}/download/v${version}/${PLUGIN}.zip`,
        downloadFileSize: size,
        creationDate: new Date().toUTCString().replace('GMT', '+0000'),
    }
    await writeFile(
        'dist/appcast.json',
        `${JSON.stringify(appcast, null, 4)}\n`,
    )
}

await rm(BUNDLE, { recursive: true, force: true })
await writeManifest()

const contexts = await Promise.all([
    // Sketch runs the script in JavaScriptCore, where require() gives its
    // own modules: its API, and the Node-like core modules it ships (events
    // for sketch-module-web-view). The footer exposes the manifest's
    // handlers (onRun, onShutdown) from the bundle's exports.
    esbuild.context({
        ...shared,
        entryPoints: ['src/main.ts'],
        outfile: `${SKETCH}/main.js`,
        // Always minified: Sketch fails to parse the readable bundle, where
        // sketch-module-web-view's comments are kept
        minify: true,
        target: 'es2017',
        format: 'iife',
        globalName: '__soaringSymbols',
        external: ['sketch', 'sketch/*', 'events'],
        // Sketch looks the handlers up on the script's `this`, which is not
        // the global object, so a top-level var or function isn't found:
        // they go on `this`, as skpm does
        footer: {
            js: [
                'this.onRun = function (context) { return __soaringSymbols.onRun(context) };',
                'this.onShutdown = function (context) { return __soaringSymbols.onShutdown(context) };',
            ].join('\n'),
        },
    }),
    esbuild.context({
        ...shared,
        entryPoints: ['src/ui.ts'],
        write: false,
        outfile: `${RESOURCES}/ui.js`,
        target: 'es2020',
        format: 'iife',
        plugins: [inlineUI],
    }),
])

if (watch) {
    await Promise.all(contexts.map((ctx) => ctx.watch()))
} else {
    await Promise.all(contexts.map((ctx) => ctx.rebuild()))
    await Promise.all(contexts.map((ctx) => ctx.dispose()))
    if (zip) {
        await rm(`${BUNDLE}.zip`, { force: true })
        // ditto keeps the bundle a folder that Finder and Sketch recognize;
        // without macOS's extended attributes, which would add ._ files
        execFileSync(
            'ditto',
            [
                '-c',
                '-k',
                '--norsrc',
                '--noextattr',
                '--keepParent',
                PLUGIN,
                `${PLUGIN}.zip`,
            ],
            { cwd: 'dist' },
        )
        await writeAppcast()
    }
}
