# RowDefinition and ColumnDefinition

```ts
import { ColumnDefinition, RowDefinition, makeGriddle } from "griddle-effect"

const Grid = makeGriddle({
  definition: RowDefinition({
    rowKey: "id",
    cssClassName: ({ rowData, index }) => (index % 2 ? "odd" : undefined),
    columns: [ColumnDefinition({ id: "name", title: "Person", order: 1 })]
  })
})
```

Both helpers return the object you give them. They exist for typing.

## RowDefinition

| Field | Meaning |
| --- | --- |
| `rowKey` | Property that identifies a row. Throws `Griddle: rowKey property 'x' does not exist in row data` when missing. |
| `cssClassName` | String, or `({ rowData, index }) => string`. |
| `columns` | A list of `ColumnDefinition`. When present, only these columns show, in `order`. |

## ColumnDefinition

| Field | Meaning |
| --- | --- |
| `id` | Property name in the row data. Required. |
| `title`, `order`, `visible`, `sortable`, `filterable` | As in v1. |
| `customComponent` | `(h, { value, rowData, index, column, extraData }) => content` for the cell. |
| `customHeadingComponent` | `(h, { column, extraData }) => content` for the heading. It replaces the sort button. |
| `cssClassName` | String, or a function of the cell props. |
| `headerCssClassName` | String, or `({ column }) => string`. |
| `sortMethod` | `(a, b, rowA, rowB) => number`, ascending. |
| `extraData` | Anything. Handed back to renderers and class functions. |

Not supported yet: column `width`.
