// The plugin script, which owns the document: it opens the panel (ui.html in
// a web view), places the marks the UI sends on the canvas and keeps the
// settings. The UI (ui.ts) finds the marks; this script never touches the
// network.
import BrowserWindow from 'sketch-module-web-view'
import sketch, { type Document, type Layer } from 'sketch'
import Settings from 'sketch/settings'
import {
    DEFAULT_SETTINGS,
    type MarkPayload,
    PANEL_ID,
    type Settings as PluginSettings,
    type UIMessage,
} from './messages'

const SETTINGS_KEY = 'settings'

// The open panel's native window (NSPanel), which sketch-module-web-view
// keeps in the main thread's dictionary under the panel's identifier.
// getWebview() would wrap it in a new BrowserWindow, which registers the
// web view's message handler again and throws, so it is used as it is.
const openPanel = () =>
    NSThread.mainThread().threadDictionary()[PANEL_ID] as
        | { makeKeyAndOrderFront(sender: null): void; close(): void }
        | null
        | undefined

const loadSettings = (): PluginSettings => {
    const saved = Settings.settingForKey(SETTINGS_KEY) as
        | Partial<PluginSettings>
        | undefined

    return { ...DEFAULT_SETTINGS, ...saved }
}

// Layers that take a mark inside them when they are the one selected layer
const CONTAINER_TYPES = new Set(['Artboard', 'SymbolMaster'])

const selectedContainer = (document: Document): Layer | undefined => {
    const { layers } = document.selectedLayers
    if (layers.length !== 1) return undefined
    const [layer] = layers

    return CONTAINER_TYPES.has(layer.type) ? layer : undefined
}

// The middle of what the canvas shows, in page coordinates, when Sketch
// lets the plugin see it
const viewportCenter = (document: Document) => {
    try {
        const rect = document.sketchObject
            .contentDrawView()
            .visibleContentRect()

        return {
            x: Number(rect.origin.x) + Number(rect.size.width) / 2,
            y: Number(rect.origin.y) + Number(rect.size.height) / 2,
        }
    } catch {
        return undefined
    }
}

const createMark = (mark: MarkPayload): Layer => {
    const layer = sketch.createLayerFromData(mark.svg, 'svg')
    layer.name = mark.name
    // The SVG's width and height make Sketch import it at the size; should
    // a version not follow them, scale it as Layer → Transform → Scale does,
    // which keeps the vectors and their strokes in proportion
    const { width } = layer.frame
    if (width > 0 && Math.abs(width - mark.size) > 0.5) {
        try {
            layer.sketchObject.multiplyBy(mark.size / width)
        } catch {
            // Left at the size it was imported at
        }
    }

    return layer
}

const insert = (mark: MarkPayload) => {
    const document = sketch.getSelectedDocument()
    if (!document) {
        sketch.UI.message('Open a document to insert a mark')

        return
    }
    const layer = createMark(mark)
    const container = selectedContainer(document)
    const { frame } = layer
    let center: { x: number; y: number } | undefined

    if (container) {
        layer.parent = container
        frame.x = Math.round((container.frame.width - frame.width) / 2)
        frame.y = Math.round((container.frame.height - frame.height) / 2)
    } else {
        layer.parent = document.selectedPage
        center = viewportCenter(document)
        if (center) {
            frame.x = Math.round(center.x - frame.width / 2)
            frame.y = Math.round(center.y - frame.height / 2)
        }
    }
    layer.frame = frame

    document.selectedLayers.clear()
    layer.selected = true
    // At the page's origin when the viewport is unknown: bring it into view
    if (!container && !center) document.centerOnLayer(layer)
    sketch.UI.message(`Inserted ${mark.name}`)
}

const isMarkPayload = (data: unknown): data is MarkPayload => {
    const mark = data as MarkPayload | undefined

    return (
        typeof mark?.svg === 'string' &&
        typeof mark.name === 'string' &&
        typeof mark.size === 'number'
    )
}

export const onRun = () => {
    // Running the command again brings the open panel to the front
    const open = openPanel()
    if (open) {
        open.makeKeyAndOrderFront(null)

        return
    }

    const panel = new BrowserWindow({
        identifier: PANEL_ID,
        title: 'Soaring Symbols',
        width: 360,
        height: 560,
        minWidth: 320,
        minHeight: 400,
        alwaysOnTop: true,
        remembersWindowFrame: true,
        show: false,
    })
    panel.once('ready-to-show', () => panel.show())

    const { webContents } = panel
    webContents.on('ready', () => loadSettings())
    webContents.on('insert', (message: UIMessage) => {
        if (message.type !== 'insert' || !isMarkPayload(message.mark)) return
        try {
            insert(message.mark)
        } catch (error) {
            sketch.UI.message(`Couldn't insert the mark: ${String(error)}`)
        }
    })
    webContents.on('settings', (message: UIMessage) => {
        if (message.type === 'settings') {
            Settings.setSettingForKey(SETTINGS_KEY, message.settings)
        }
    })
    webContents.on('notify', (message: UIMessage) => {
        if (message.type === 'notify') sketch.UI.message(message.message)
    })

    panel.loadURL('ui.html')
}

// Sketch calls this when the plugin is turned off, updated or removed
export const onShutdown = () => {
    // Closing it runs the library's cleanup, which forgets the panel
    openPanel()?.close()
}
