import { ColumnDefinition, makeGriddle, RowDefinition } from "griddle-effect"
import { makePeople } from "../data.ts"

const teamOrder = ["gold", "green", "blue", "red"]

// Declarative columns, like v1's <RowDefinition> and <ColumnDefinition>, as plain objects.
export const Grid = makeGriddle({
  name: "CustomColumns",
  definition: RowDefinition({
    rowKey: "id",
    cssClassName: ({ rowData }) => (Number(rowData["score"]) > 900 ? "is-top" : undefined),
    columns: [
      ColumnDefinition({ id: "name", title: "Person", order: 1 }),
      ColumnDefinition({
        id: "team",
        order: 2,
        // Ascending comparator: sort teams by rank, not alphabetically.
        sortMethod: (a, b) => teamOrder.indexOf(String(a)) - teamOrder.indexOf(String(b)),
        customComponent: (h, { value }) => h.span.class(`team-${String(value)}`).children(String(value))
      }),
      ColumnDefinition({
        id: "score",
        order: 3,
        extraData: { max: 1000 },
        customComponent: (h, { value, extraData }) => {
          const max = (extraData as { max: number }).max
          return h.span.class("score").children(
            h.span.class("score__bar").attr("style", `width:${Math.round((Number(value) / max) * 80)}px`),
            String(value)
          )
        }
      }),
      ColumnDefinition({ id: "joined", title: "Joined", order: 4, headerCssClassName: "is-date" }),
      ColumnDefinition({ id: "id", visible: false })
    ]
  })
})
export const props = { data: makePeople(60), config: { pageSize: 6 } }
