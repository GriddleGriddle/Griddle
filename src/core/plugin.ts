import * as A from "./actions.ts"
import { MISSING_DATA } from "./state.ts"
import { clampPage, windowRange } from "./math.ts"
import type { SortSpec } from "./math.ts"
import type { ColumnProperties } from "./state.ts"
import type { GriddlePlugin, GriddleView, SelectorImpl, Selectors } from "../plugin.ts"

const NO_SORT_METHODS: Readonly<Record<string, never>> = Object.freeze({})

const sel = <T>(f: SelectorImpl<T>) => f

/**
 * The headless base layer. Like Griddle v1 without LocalPlugin, it is a pass-through:
 * `data` is treated as the already-sorted, already-filtered page. Add `LocalPlugin`
 * to compute those client-side.
 */
export const CorePlugin: GriddlePlugin = {
  name: "core",
  events: A.coreActions,
  selectors: {
    data: sel(({ data }) => data),
    loading: sel(({ data }) => data === MISSING_DATA),
    sortMethods: sel(() => NO_SORT_METHODS),
    rowKeyOf: sel<Selectors["rowKeyOf"]>(({ state }) => {
      const key = state.rowKey
      if (key === "") return (row, index) => String(row["id"] ?? row["griddleKey"] ?? index)
      return (row) => {
        if (!(key in row)) throw new Error(`Griddle: rowKey property '${key}' does not exist in row data`)
        return String(row[key])
      }
    }),
    columnIds: sel(({ state }, s) => {
      if (state.columns.length > 0) return state.columns.map((c) => c.id)
      const first = s.data[0]
      return first ? Object.keys(first) : []
    }),
    columns: sel(({ state }, s) => {
      const props = new Map(state.columns.map((c) => [c.id, c]))
      return s.columnIds
        .map((id, i) => ({ ...props.get(id), id, order: props.get(id)?.order ?? i }))
        .filter((c) => c.visible !== false)
        .sort((a, b) => a.order - b.order)
        .map((c) => ({
          ...c,
          title: c.title ?? c.id,
          sortDirection: state.sort.find((x) => x.column === c.id)?.direction ?? null
        }))
    }),
    filteredData: sel((_c, s) => s.data),
    sortedData: sel((_c, s) => s.filteredData),
    total: sel((_c, s) => s.sortedData.length),
    maxPage: sel(() => 1),
    pageData: sel((_c, s) => s.sortedData),
    window: sel(({ state }, s) =>
      state.rowHeight > 0 && state.viewportHeight > 0
        ? windowRange({
          total: s.pageData.length,
          scrollTop: state.scrollTop,
          viewportHeight: state.viewportHeight,
          rowHeight: state.rowHeight,
          overscan: state.overscan
        })
        : null),
    visibleRows: sel((_c, s) => {
      const { start, end } = s.window ?? { start: 0, end: s.pageData.length }
      return s.pageData.slice(start, end).map((data, i) => ({ key: s.rowKeyOf(data, start + i), index: start + i, data }))
    }),
    pagination: sel(({ state }, s) => {
      const page = clampPage(state.page, s.maxPage)
      return {
        page,
        pageSize: state.pageSize,
        maxPage: s.maxPage,
        total: s.total,
        hasNext: page < s.maxPage,
        hasPrevious: page > 1
      }
    }),
    view: sel(({ state }, s): GriddleView => ({
      rows: s.visibleRows,
      columns: s.columns,
      pagination: s.pagination,
      window: s.window,
      filter: state.filter,
      settingsOpen: state.settingsOpen,
      loading: s.loading,
      enableSettings: state.enableSettings,
      text: state.text,
      settings: state.settings,
      state
    }))
  },
  selectorDeps: {
    data: ({ data }) => [data],
    loading: ({ data }) => [data],
    sortMethods: () => [],
    rowKeyOf: ({ state }) => [state.rowKey],
    columnIds: ({ state }, s) => [state.columns, s.data],
    columns: ({ state }, s) => [s.columnIds, state.columns, state.sort],
    filteredData: (_c, s) => [s.data],
    sortedData: (_c, s) => [s.filteredData],
    total: (_c, s) => [s.sortedData],
    maxPage: () => [],
    pageData: (_c, s) => [s.sortedData],
    window: ({ state }, s) => [state.rowHeight, state.viewportHeight, state.scrollTop, state.overscan, s.pageData.length],
    visibleRows: (_c, s) => [s.pageData, s.window, s.rowKeyOf],
    pagination: ({ state }, s) => [state.page, state.pageSize, s.maxPage, s.total]
  },
  reducers: {
    [A.SET_FILTER]: (state, { filter }) => ({ ...state, filter: String(filter ?? ""), page: 1, scrollTop: 0 }),
    [A.SET_PAGE]: (state, { page }, { sel }) => ({ ...state, page: clampPage(Number(page), sel.maxPage), scrollTop: 0 }),
    [A.NEXT_PAGE]: (state, _p, { sel }) => ({ ...state, page: clampPage(state.page + 1, sel.maxPage), scrollTop: 0 }),
    [A.PREVIOUS_PAGE]: (state, _p, { sel }) => ({ ...state, page: clampPage(state.page - 1, sel.maxPage), scrollTop: 0 }),
    [A.SET_PAGE_SIZE]: (state, { pageSize }) => ({ ...state, pageSize: Math.max(1, Math.trunc(Number(pageSize))), page: 1 }),
    [A.TOGGLE_SORT]: (state, { column }) => {
      const current = state.sort.find((s) => s.column === column)?.direction
      const next: ReadonlyArray<SortSpec> = current === undefined
        ? [{ column, direction: "asc" }]
        : current === "asc"
        ? [{ column, direction: "desc" }]
        : []
      return { ...state, sort: next }
    },
    [A.SET_SORT]: (state, { sort }) => ({ ...state, sort }),
    [A.SCROLLED]: (state, { top }) => ({ ...state, scrollTop: Math.max(0, Number(top) || 0) }),
    [A.SET_VIEWPORT]: (state, { height }) => ({ ...state, viewportHeight: Math.max(0, Number(height) || 0) }),
    [A.TOGGLE_COLUMN]: (state, { id }, { sel }) => {
      const base: ReadonlyArray<ColumnProperties> = state.columns.length > 0 ? state.columns : sel.columnIds.map((c) => ({ id: c }))
      return { ...state, columns: base.map((c) => (c.id === id ? { ...c, visible: c.visible === false } : c)) }
    },
    [A.TOGGLE_SETTINGS]: (state) => ({ ...state, settingsOpen: !state.settingsOpen }),
    [A.SET_SETTING]: (state, { key, value }) => ({ ...state, settings: { ...state.settings, [key]: value } })
  }
}
