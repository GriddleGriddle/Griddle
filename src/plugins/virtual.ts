import { Schema } from "effect"
import { VirtualList } from "effect/ui/kit"
import type { GriddlePlugin } from "../plugin.ts"

export const VirtualScrollConfig = Schema.Struct({
  rowHeight: Schema.Number,
  viewportHeight: Schema.Number,
  overscan: Schema.optional(Schema.Number)
})
export type VirtualScrollConfig = typeof VirtualScrollConfig.Type

/**
 * Port of Griddle v1's position/virtual scrolling. Config is a Schema, so a bad value fails at
 * plugin creation. In the UI the rows are windowed by Effect UI's `VirtualList` (from `effect/ui/kit`)
 * drawn as a `<tbody>`: it owns scrolling, overscan, focus retention and the spacer rows, so a scroll
 * never goes through the grid's own update. The windowing math in the core (`window`, `visibleRows`)
 * stays for headless use, where there is no DOM to scroll.
 *
 * Rows are fixed height (`rowHeight`), so the list runs with `measure: false` and needs no measuring.
 */
export const VirtualScrollPlugin = (config: VirtualScrollConfig): GriddlePlugin => {
  const c = Schema.decodeUnknownSync(VirtualScrollConfig)(config)
  return {
    name: "virtual-scroll",
    initialState: { rowHeight: c.rowHeight, viewportHeight: c.viewportHeight, overscan: c.overscan ?? 3 },
    styles: { Table: "griddle-virtual" },
    components: {
      Table: (h, ctx) => {
        const rows = ctx.sel.pageData as ReadonlyArray<Record<string, unknown>>
        const keyOf = (row: Record<string, unknown>, i: number) => String(row["id"] ?? row["griddleKey"] ?? i)
        return VirtualList(h, {
          key: "griddle-virtual-list",
          props: { count: rows.length, itemSize: c.rowHeight, measure: false, overscan: c.overscan ?? 3 },
          view: (list) =>
            list.viewport(
              h.div.class(ctx.cls("Table")).attr("data-virtual", "true").attr("style", `height:${c.viewportHeight}px;overflow:auto;`)
            ).children(
              list.table(h.table.class(ctx.cls("TableInner")).attr("style", "width:100%;border-collapse:collapse;")).children(
                ctx.components.TableHead(h, ctx),
                list.list(h.tbody).children(
                  list.items.map((index) => {
                    const data = rows[index]!
                    const row = { key: keyOf(data, index), index, data }
                    // The Row component builds the <tr>, so a Row override applies in virtual mode too.
                    const element = ctx.components.Row(h, { ...ctx, row }).key(row.key)
                    return list.item({ element, index })
                  })
                )
              )
            )
        })
      }
    }
  }
}
