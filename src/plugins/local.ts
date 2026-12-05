import { filterRows, maxPage, paginate, sortRows } from "../core/math.ts"
import type { GriddlePlugin } from "../plugin.ts"

/**
 * Port of Griddle v1's LocalPlugin: sort, filter and paginate `data` client-side.
 * It only overrides selectors, exactly like v1; the core reducers stay as they are.
 */
export const LocalPlugin = (): GriddlePlugin => ({
  name: "local",
  selectors: {
    filteredData: ({ state }, s) => {
      const props = new Map(state.columns.map((c) => [c.id, c]))
      return filterRows(s.data, state.filter, (col) => props.get(col)?.filterable !== false && col !== "griddleKey")
    },
    sortedData: ({ state }, s) => sortRows(s.filteredData, state.sort, s.sortMethods),
    total: (_c, s) => s.sortedData.length,
    maxPage: ({ state }, s) => maxPage(s.total, state.pageSize),
    pageData: ({ state }, s) => paginate(s.sortedData, state.page, state.pageSize)
  },
  selectorDeps: {
    filteredData: ({ state }, s) => [s.data, state.filter, state.columns],
    sortedData: ({ state }, s) => [s.filteredData, state.sort, s.sortMethods],
    total: (_c, s) => [s.sortedData],
    maxPage: ({ state }, s) => [s.total, state.pageSize],
    pageData: ({ state }, s) => [s.sortedData, state.page, state.pageSize]
  }
})
