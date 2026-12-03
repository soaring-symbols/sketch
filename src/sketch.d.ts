// The parts of Sketch's JavaScript API (https://developer.sketch.com/reference/api/)
// that main.ts uses. Sketch provides these modules at run time; the build
// leaves them out of the bundle.

declare module 'sketch' {
    export interface Rectangle {
        x: number
        y: number
        width: number
        height: number
    }

    export interface Layer {
        readonly type: string
        name: string
        frame: Rectangle
        parent: Layer | Page
        selected: boolean
        /** The native object (MSLayer) behind the layer. */
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        readonly sketchObject: any
    }

    export type Page = Layer

    export interface Selection {
        readonly layers: Layer[]
        clear(): Selection
    }

    export interface Document {
        readonly selectedPage: Page
        readonly selectedLayers: Selection
        centerOnLayer(layer: Layer): void
        /** The native object (MSDocument) behind the document. */
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        readonly sketchObject: any
    }

    const sketch: {
        getSelectedDocument(): Document | undefined
        /** Imports an SVG as a group of shapes. */
        createLayerFromData(data: string, type: 'svg'): Layer
        UI: { message(text: string): void }
    }
    export default sketch
}

declare module 'sketch/settings' {
    const Settings: {
        settingForKey(key: string): unknown
        setSettingForKey(key: string, value: unknown): void
    }
    export default Settings
}

// Cocoa, as Sketch's JavaScriptCore bridges it
// eslint-disable-next-line @typescript-eslint/no-explicit-any
declare const NSThread: any
