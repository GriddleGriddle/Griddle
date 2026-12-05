import { Schema } from "effect"

export const SortDirection = Schema.Literals(["asc", "desc"])
export const SortSpec = Schema.Struct({ column: Schema.String, direction: SortDirection })

export const ColumnProperties = Schema.Struct({
  id: Schema.String,
  title: Schema.optional(Schema.String),
  order: Schema.optional(Schema.Number),
  visible: Schema.optional(Schema.Boolean),
  sortable: Schema.optional(Schema.Boolean),
  filterable: Schema.optional(Schema.Boolean)
})
export type ColumnProperties = typeof ColumnProperties.Type

export const RowSchema = Schema.Record(Schema.String, Schema.Unknown)
export const Rows = Schema.Array(RowSchema)

/** Stand-in for data that has not arrived (`data` null or undefined). The grid shows its Loading component. */
export const MISSING_DATA: ReadonlyArray<Record<string, unknown>> = Object.freeze([])

/** Everything the grid remembers between renders. Plain, serializable data. */
export const GriddleState = Schema.Struct({
  filter: Schema.String,
  sort: Schema.Array(SortSpec),
  page: Schema.Number,
  pageSize: Schema.Number,
  columns: Schema.Array(ColumnProperties),
  scrollTop: Schema.Number,
  viewportHeight: Schema.Number,
  rowHeight: Schema.Number,
  overscan: Schema.Number,
  settingsOpen: Schema.Boolean,
  /** Property that identifies a row (v1 `RowDefinition rowKey`). Empty: `id`, then `griddleKey`, then the index. */
  rowKey: Schema.String,
  /** Show the settings toggle and panel (v1 `enableSettings`). */
  enableSettings: Schema.Boolean,
  /** Text overrides (v1 `textProperties`): settingsToggle, filterPlaceholder, next, previous, noResults, loading. */
  text: Schema.Record(Schema.String, Schema.String),
  /** Plugin-owned state, keyed by whatever the plugin picks (v1's `positionSettings`). */
  settings: Schema.Record(Schema.String, Schema.Unknown)
})
export type GriddleState = typeof GriddleState.Type

/** What a caller may set up front. Every field is optional. */
export const GriddleConfig = Schema.Struct({
  filter: Schema.optional(Schema.String),
  sort: Schema.optional(Schema.Array(SortSpec)),
  page: Schema.optional(Schema.Number),
  pageSize: Schema.optional(Schema.Number),
  columns: Schema.optional(Schema.Array(ColumnProperties)),
  rowHeight: Schema.optional(Schema.Number),
  viewportHeight: Schema.optional(Schema.Number),
  overscan: Schema.optional(Schema.Number),
  rowKey: Schema.optional(Schema.String),
  enableSettings: Schema.optional(Schema.Boolean),
  text: Schema.optional(Schema.Record(Schema.String, Schema.String)),
  settings: Schema.optional(Schema.Record(Schema.String, Schema.Unknown))
})
export type GriddleConfig = typeof GriddleConfig.Type

export const defaultState: GriddleState = {
  filter: "",
  sort: [],
  page: 1,
  pageSize: 10,
  columns: [],
  scrollTop: 0,
  viewportHeight: 0,
  rowHeight: 0,
  overscan: 3,
  settingsOpen: false,
  rowKey: "",
  enableSettings: true,
  text: {},
  settings: {}
}

/** A Redux-ish action. Plugins add their own `type`s. */
export interface Action {
  readonly type: string
  readonly payload?: unknown
}
export const ActionSchema = Schema.Struct({ type: Schema.String, payload: Schema.optional(Schema.Unknown) })
