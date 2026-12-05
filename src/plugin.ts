import type { Action, ColumnProperties, GriddleState } from "./core/state.ts"
import type { Row, RowWindow, SortDirection } from "./core/math.ts"

export type ComponentName =
  | "Layout" | "Table" | "TableHead" | "HeaderCell" | "TableBody" | "Row" | "Cell"
  | "Filter" | "Pagination" | "PageDropdown" | "Settings" | "NoResults" | "Loading"

/** One visible row, plain data. `index` is the row's index in the original data. */
export interface RowView {
  readonly key: string
  readonly index: number
  readonly data: Row
}
export interface ColumnView extends ColumnProperties {
  readonly title: string
  readonly sortDirection: SortDirection | null
}
export interface PaginationView {
  readonly page: number
  readonly pageSize: number
  readonly maxPage: number
  readonly total: number
  readonly hasNext: boolean
  readonly hasPrevious: boolean
}

/** What the headless core hands back: plain data, no UI. */
export interface GriddleView {
  readonly rows: ReadonlyArray<RowView>
  readonly columns: ReadonlyArray<ColumnView>
  readonly pagination: PaginationView
  readonly window: RowWindow | null
  readonly filter: string
  readonly settingsOpen: boolean
  /** True when `data` is null or undefined: the data has not arrived yet. */
  readonly loading: boolean
  readonly enableSettings: boolean
  readonly text: Readonly<Record<string, string>>
  readonly settings: Readonly<Record<string, unknown>>
  readonly state: GriddleState
}

/** Every selector a plugin may define or override. `view` is the one callers read. */
export interface Selectors {
  readonly data: ReadonlyArray<Row>
  readonly columnIds: ReadonlyArray<string>
  readonly columns: ReadonlyArray<ColumnView>
  readonly filteredData: ReadonlyArray<Row>
  readonly sortedData: ReadonlyArray<Row>
  readonly maxPage: number
  readonly total: number
  readonly pageData: ReadonlyArray<Row>
  readonly window: RowWindow | null
  readonly visibleRows: ReadonlyArray<RowView>
  readonly pagination: PaginationView
  readonly view: GriddleView
  /** Row key function: honors `state.rowKey`, else `id`, `griddleKey`, then the index. */
  readonly rowKeyOf: (row: Row, index: number) => string
  /** Per-column compare functions, plus `"*"` for a default. Used by LocalPlugin's sort. */
  readonly sortMethods: Readonly<Record<string, CompareFn>>
  readonly loading: boolean
  readonly [name: string]: unknown
}

/** Ascending comparator for one column. `a`/`b` are the cell values; the rows are passed too. */
export type CompareFn = (a: unknown, b: unknown, rowA: Row, rowB: Row) => number

export interface SelectorContext {
  readonly data: ReadonlyArray<Row>
  readonly state: GriddleState
}

/**
 * `sel` is the final composed selector set (so overriding `sortedData` also changes
 * `pageData`). `base` is the previous layer's version of this same selector.
 */
export type SelectorImpl<T = unknown> = (ctx: SelectorContext, sel: Selectors, base: () => T) => T

/**
 * Declares what a selector reads, so its result can be reused while those inputs keep the same
 * identity. Return the state fields and upstream selectors the selector depends on.
 */
export type SelectorDeps = (ctx: SelectorContext, sel: Selectors) => ReadonlyArray<unknown>

export interface ReducerEnv {
  readonly data: ReadonlyArray<Row>
  /** Selectors resolved against the state the reducer received. */
  readonly sel: Selectors
  /** The previous layer's reducer for this action type. */
  readonly base: (state: GriddleState, payload?: unknown) => GriddleState
}
export type Reducer = (state: GriddleState, payload: any, env: ReducerEnv) => GriddleState

/** Props every default (and overriding) component receives. `h` is the Effect UI builder. */
export interface ComponentContext {
  readonly view: GriddleView
  readonly sel: Selectors
  /** Message builders: `ctx.msg.setPage(2)` is the value to give `.on("click", ...)`. */
  readonly msg: Readonly<Record<string, (...args: any[]) => unknown>>
  /** Class name for a component after plugin style merging. */
  readonly cls: (name: string, ...extra: Array<string | undefined>) => string
  /** The component set after plugin merging, to call children by name. */
  readonly components: Readonly<Record<ComponentName, ComponentImpl>>
  /** Per-component extras: a row, a column, a cell value... */
  readonly [extra: string]: any
}
export type ComponentImpl = (h: any, ctx: ComponentContext) => any

/** The v1 plugin shape, plus Effect-friendly spots. Every field is optional. */
export interface GriddlePlugin {
  readonly name?: string
  /** Merged over the default state; `settings` is deep-merged one level. */
  readonly initialState?: Partial<Omit<GriddleState, "settings">> & { readonly settings?: Record<string, unknown> }
  readonly components?: Partial<Record<ComponentName, ComponentImpl>>
  /**
   * Wrap the component built so far (v1's `RowEnhancer`/`CellEnhancer` idea): `Cell: (base) => (h, ctx) => ...`.
   * Applied after `components` of the same plugin, in plugin order.
   */
  readonly wrapComponents?: Partial<Record<ComponentName, (base: ComponentImpl) => ComponentImpl>>
  /** Class names per component, joined across plugins in order. */
  readonly styles?: Partial<Record<ComponentName | (string & {}), string>>
  /** Reducers by action type. Later plugins win; `env.base` reaches the earlier one. */
  readonly reducers?: Readonly<Record<string, Reducer>>
  readonly selectors?: Readonly<Record<string, SelectorImpl<any>>>
  /**
   * Optional dependencies per selector. A selector with deps is memoized per grid instance and only
   * recomputed when a dep changes identity. A selector without deps always recomputes, so a plugin
   * that overrides a selector without declaring deps switches memoization off for that selector.
   * `"inherit"` keeps the previous layer's deps, for a wrapper whose result depends only on `base()`.
   */
  readonly selectorDeps?: Readonly<Record<string, SelectorDeps | "inherit">>
  /** Extra action creators. They show up in `actions` (headless) and `ctx.msg` (UI). */
  readonly events?: Readonly<Record<string, (...args: any[]) => Action>>
}

/** A plugin, or a function that makes one. Both work in `plugins=[...]`. */
export type PluginInput = GriddlePlugin | (() => GriddlePlugin)

export interface ComposedPlugins {
  readonly plugins: ReadonlyArray<GriddlePlugin>
  readonly initialState: GriddleState
  readonly components: Readonly<Record<ComponentName, ComponentImpl>>
  readonly styles: Readonly<Record<string, string>>
  readonly reducers: Readonly<Record<string, Reducer>>
  readonly selectors: Readonly<Record<string, SelectorImpl<any>>>
  readonly selectorDeps: Readonly<Record<string, SelectorDeps>>
  readonly events: Readonly<Record<string, (...args: any[]) => Action>>
}
