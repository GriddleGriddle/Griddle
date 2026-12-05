import type { Action, GriddleState } from "./state.ts"
import type { SortSpec } from "./math.ts"

export const SET_FILTER = "GRIDDLE_SET_FILTER"
export const SET_PAGE = "GRIDDLE_SET_PAGE"
export const NEXT_PAGE = "GRIDDLE_NEXT_PAGE"
export const PREVIOUS_PAGE = "GRIDDLE_PREVIOUS_PAGE"
export const SET_PAGE_SIZE = "GRIDDLE_SET_PAGE_SIZE"
export const TOGGLE_SORT = "GRIDDLE_TOGGLE_SORT"
export const SET_SORT = "GRIDDLE_SET_SORT"
export const SCROLLED = "GRIDDLE_SCROLLED"
export const SET_VIEWPORT = "GRIDDLE_SET_VIEWPORT"
export const TOGGLE_COLUMN = "GRIDDLE_TOGGLE_COLUMN"
export const TOGGLE_SETTINGS = "GRIDDLE_TOGGLE_SETTINGS"
export const SET_SETTING = "GRIDDLE_SET_SETTING"

/** The core action creators. Plugin `events` are added next to these. */
export const coreActions = {
  setFilter: (filter: string): Action => ({ type: SET_FILTER, payload: { filter } }),
  setPage: (page: number): Action => ({ type: SET_PAGE, payload: { page } }),
  nextPage: (): Action => ({ type: NEXT_PAGE }),
  previousPage: (): Action => ({ type: PREVIOUS_PAGE }),
  setPageSize: (pageSize: number): Action => ({ type: SET_PAGE_SIZE, payload: { pageSize } }),
  toggleSort: (column: string): Action => ({ type: TOGGLE_SORT, payload: { column } }),
  setSort: (sort: ReadonlyArray<SortSpec>): Action => ({ type: SET_SORT, payload: { sort } }),
  scrolled: (top: number): Action => ({ type: SCROLLED, payload: { top } }),
  setViewport: (height: number): Action => ({ type: SET_VIEWPORT, payload: { height } }),
  toggleColumn: (id: string): Action => ({ type: TOGGLE_COLUMN, payload: { id } }),
  toggleSettings: (): Action => ({ type: TOGGLE_SETTINGS }),
  setSetting: (key: string, value: unknown): Action => ({ type: SET_SETTING, payload: { key, value } })
}
export type PatchState = Partial<GriddleState>
