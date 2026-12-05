import { Griddle } from "griddle-effect"
import { makePeople } from "../data.ts"

// The default grid: sort by clicking a header, filter, page, show or hide columns in Settings.
export const Grid = Griddle
export const props = { data: makePeople(40), config: { pageSize: 6 } }
