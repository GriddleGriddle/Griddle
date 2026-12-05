/** The examples call `log(...)`; the example page shows the lines in the panel under the grid. */
let sink: ((line: string) => void) | null = null
export const setLogSink = (f: ((line: string) => void) | null) => { sink = f }
export const log = (line: string) => sink?.(line)
