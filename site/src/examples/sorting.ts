import { Griddle } from "griddle-effect"
import { makePeople } from "../data.ts"

// Initial sort, page size and filter all come from `config`. The same fields live in state afterwards.
export const Grid = Griddle
export const props = {
  data: makePeople(120),
  config: {
    pageSize: 5,
    sort: [{ column: "score", direction: "desc" as const }],
    filter: "a",
    text: { filterPlaceholder: "Filter by any column..." }
  }
}
