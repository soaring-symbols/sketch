// Messages between the plugin's UI (ui.ts, in a web view) and the plugin
// script that owns the document (main.ts)

export interface Settings {
    /** Width and height of an inserted mark, in pixels. */
    size: number
    /** Six-digit hex color that mono marks are painted with. */
    monoColor: string
}

export const DEFAULT_SETTINGS: Settings = { size: 64, monoColor: '#000000' }

export const SIZES = [16, 24, 32, 48, 64, 96, 128, 256]

/** What an inserted mark carries from the UI. */
export interface MarkPayload {
    /** The SVG source, already tinted when mono and sized to `size`. */
    svg: string
    name: string
    size: number
}

/**
 * What the UI sends. In Sketch each is an event of the web view named after
 * its `type`; the plugin answers `ready` with the saved settings.
 */
export type UIMessage =
    | { type: 'ready' }
    | { type: 'insert'; mark: MarkPayload }
    | { type: 'settings'; settings: Settings }
    | { type: 'notify'; message: string; error?: boolean }

/** What the dev host posts to the UI, standing in for the answer to `ready`. */
export type MainMessage = { type: 'init'; settings: Settings }

/** The window's identifier, which reopening the panel and shutdown look up. */
export const PANEL_ID = 'org.soaringsymbols.sketch.panel'
