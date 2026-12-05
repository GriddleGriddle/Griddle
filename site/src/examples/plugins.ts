import { makeGriddle } from "griddle-effect"
import type { GriddlePlugin } from "griddle-effect"
import { makePeople } from "../data.ts"

// A plugin can add actions (events), reducers, and wrap any component (v1's RowEnhancer idea).
// This one lets you click a row to select it. The selection lives in `state.settings`.
const SelectionPlugin: GriddlePlugin = {
  name: "selection",
  events: { selectRow: (key: string) => ({ type: "SELECT_ROW", payload: { key } }) },
  reducers: {
    SELECT_ROW: (state, { key }) => ({
      ...state,
      settings: { ...state.settings, selected: state.settings["selected"] === key ? null : key }
    })
  },
  wrapComponents: {
    Row: (base) => (h, ctx) => {
      const selected = ctx.view.settings["selected"] === ctx.row.key
      const row = base(h, {
        ...ctx,
        cls: (name: string, ...extra: Array<string | undefined>) => ctx.cls(name, ...extra, name === "Row" && selected ? "is-selected" : undefined)
      })
      return row.on("click", ctx.msg["selectRow"]!(ctx.row.key))
    }
  }
}

export const Grid = makeGriddle({ name: "WithSelection", plugins: [SelectionPlugin] })
export const props = { data: makePeople(30), config: { pageSize: 6 } }
