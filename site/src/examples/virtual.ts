import { makeGriddle, VirtualScrollPlugin } from "griddle-effect"
import { makePeople } from "../data.ts"

// 100,000 rows. Only the rows in view are in the DOM; filter and sort still run over all of them.
export const Grid = makeGriddle({
  name: "Virtual100k",
  plugins: [VirtualScrollPlugin({ rowHeight: 34, viewportHeight: 340, overscan: 4 })]
})
export const props = { data: makePeople(100_000), config: { pageSize: 0 } }
