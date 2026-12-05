import { composePlugins, createSelectorMemo, initialStateFor, notifyEvents, reduce, resolveView } from "./compose.ts"
import type { GriddleEvents } from "./compose.ts"
import { DefinitionPlugin } from "./definition.ts"
import type { RowDefinitionInput } from "./definition.ts"
import { MISSING_DATA } from "./core/state.ts"
import { LocalPlugin } from "./plugins/local.ts"
import type { Row } from "./core/math.ts"
import type { Action, GriddleConfig, GriddleState } from "./core/state.ts"
import type { ComposedPlugins, GriddleView, PluginInput } from "./plugin.ts"

export interface HeadlessOptions extends GriddleConfig {
  /** `null` or `undefined` means the data has not arrived yet (`view.loading` is true). */
  readonly data?: ReadonlyArray<Row> | null
  readonly plugins?: ReadonlyArray<PluginInput>
  /** Set `false` for server-side data: skips LocalPlugin so `data` is used as the finished page. */
  readonly local?: boolean
  readonly definition?: RowDefinitionInput
  readonly events?: GriddleEvents
}

export const composeFor = (options: Pick<HeadlessOptions, "plugins" | "local" | "definition">): ComposedPlugins =>
  composePlugins([
    ...(options.local === false ? [] : [LocalPlugin()]),
    ...(options.definition ? [DefinitionPlugin(options.definition)] : []),
    ...(options.plugins ?? [])
  ])

/** Config fields only, as the initial state patch. */
export const configPatch = (o: GriddleConfig) => {
  const { filter, sort, page, pageSize, columns, rowHeight, viewportHeight, overscan, settings, rowKey, enableSettings, text } = o
  return { filter, sort, page, pageSize, columns, rowHeight, viewportHeight, overscan, settings, rowKey, enableSettings, text } as Partial<GriddleState> & {
    settings?: Record<string, unknown>
  }
}

type Handlers = Readonly<Record<string, (...args: any[]) => void>>

export interface Griddle {
  readonly getState: () => GriddleState
  /** The plain-data result: rows, columns, pagination, window. Render it however you like. */
  readonly getView: () => GriddleView
  readonly setData: (data: ReadonlyArray<Row> | null | undefined) => void
  readonly dispatch: (action: Action) => void
  /** Subscribe to view changes. Returns an unsubscribe function. */
  readonly subscribe: (listener: (view: GriddleView) => void) => () => void
  /** Core actions and plugin events, bound to dispatch: `handlers.setPage(2)`. */
  readonly handlers: Handlers
}

/**
 * The simple, non-Effect entry: a tiny store with the same pipeline as the Effect API.
 *
 *     const g = createGriddle({ data, pageSize: 20, plugins: [...] })
 *     g.handlers.toggleSort("name")
 *     g.getView().rows
 */
export const createGriddle = (options: HeadlessOptions): Griddle => {
  const composed = composeFor(options)
  const memo = createSelectorMemo()
  let data: ReadonlyArray<Row> = options.data ?? MISSING_DATA
  let state = initialStateFor(composed, configPatch(options))
  const listeners = new Set<(v: GriddleView) => void>()
  const dispatch = (action: Action) => {
    const next = reduce(composed, state, action, data, memo)
    if (next === state) return
    state = next
    notifyEvents(options.events, action, next)
    notify()
  }
  const notify = () => {
    if (listeners.size === 0) return
    const v = resolveView(composed, data, state, memo)
    listeners.forEach((l) => l(v))
  }
  return {
    getState: () => state,
    getView: () => resolveView(composed, data, state, memo),
    setData: (d) => {
      data = d ?? MISSING_DATA
      notify()
    },
    dispatch,
    subscribe: (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    handlers: Object.fromEntries(
      Object.entries(composed.events).map(([name, create]) => [name, (...args: any[]) => dispatch(create(...args))])
    )
  }
}
