import { makeGriddle } from "griddle-effect"
import { makePeople } from "../data.ts"
import { log } from "../live-log.ts"

// v1's `events` prop. The callbacks run right after the state changes; use them for side effects
// such as fetching server data. `log` appends to the panel under the grid.
export const Grid = makeGriddle({
  name: "WithEvents",
  events: {
    onFilter: (text) => log(`onFilter("${text}")`),
    onSort: (sort) => log(`onSort(${JSON.stringify(sort)})`),
    onNext: (page) => log(`onNext() -> page ${page}`),
    onPrevious: (page) => log(`onPrevious() -> page ${page}`),
    onGetPage: (page) => log(`onGetPage(${page})`)
  }
})
export const props = { data: makePeople(60), config: { pageSize: 5 } }
