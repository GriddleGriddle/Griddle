// Pure sort / filter / page / window math. No Effect, no UI, no state.

export type Row = Readonly<Record<string, unknown>>
export type SortDirection = "asc" | "desc"
export interface SortSpec {
  readonly column: string
  readonly direction: SortDirection
}
export type RowFilter = string | ((row: Row, index: number) => boolean) | Readonly<Record<string, string>>

// One collator for every comparison: `localeCompare` with options builds a new one per call.
const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" })

const compareValues = (a: unknown, b: unknown): number => {
  if (a === b) return 0
  if (a === undefined || a === null) return 1
  if (b === undefined || b === null) return -1
  if (typeof a === "number" && typeof b === "number") return a - b
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime()
  return collator.compare(String(a), String(b))
}

/** Stable multi-column sort. Returns a new array; the input is untouched. */
export const sortRows = <R extends Row>(
  rows: ReadonlyArray<R>,
  sort: ReadonlyArray<SortSpec>,
  compares: Readonly<Record<string, (a: unknown, b: unknown, rowA: Row, rowB: Row) => number>> = {}
): ReadonlyArray<R> => {
  if (sort.length === 0) return rows
  return rows
    .map((row, index) => ({ row, index }))
    .sort((a, b) => {
      for (const { column, direction } of sort) {
        const c = (compares[column] ?? compares["*"] ?? compareValues)(a.row[column], b.row[column], a.row, b.row)
        if (c !== 0) return direction === "desc" ? -c : c
      }
      return a.index - b.index
    })
    .map(({ row }) => row)
}

// `lowered` is the needle already lowercased, so it is not redone for every cell.
const includesText = (value: unknown, lowered: string) =>
  value !== undefined && value !== null && String(value).toLowerCase().includes(lowered)

/**
 * Text filter: a row matches when any filterable column contains the text.
 * Object filter: every listed column must contain its text.
 * Function filter: the predicate decides.
 */
export const filterRows = <R extends Row>(
  rows: ReadonlyArray<R>,
  filter: RowFilter | undefined,
  filterable: (column: string) => boolean = () => true
): ReadonlyArray<R> => {
  if (filter === undefined || filter === "") return rows
  if (typeof filter === "function") return rows.filter(filter)
  if (typeof filter === "string") {
    const lowered = filter.toLowerCase()
    return rows.filter((row) => Object.keys(row).some((k) => filterable(k) && includesText(row[k], lowered)))
  }
  const entries = Object.entries(filter).filter(([, text]) => text !== "").map(([k, text]) => [k, text.toLowerCase()] as const)
  return rows.filter((row) => entries.every(([k, text]) => !filterable(k) || includesText(row[k], text)))
}

/** Number of pages. Always at least 1, like Griddle v1. */
export const maxPage = (total: number, pageSize: number): number =>
  pageSize > 0 ? Math.max(1, Math.ceil(total / pageSize)) : 1

/** Clamp a 1-based page into `[1, maxPage]`. */
export const clampPage = (page: number, max: number): number => Math.min(Math.max(1, Math.trunc(page) || 1), max)

/** 1-based page slice. `pageSize <= 0` means "everything". */
export const paginate = <R>(rows: ReadonlyArray<R>, page: number, pageSize: number): ReadonlyArray<R> => {
  if (pageSize <= 0) return rows
  const start = (clampPage(page, maxPage(rows.length, pageSize)) - 1) * pageSize
  return rows.slice(start, start + pageSize)
}

export interface WindowInput {
  readonly total: number
  readonly scrollTop: number
  readonly viewportHeight: number
  readonly rowHeight: number
  readonly overscan?: number
}
export interface RowWindow {
  /** First rendered row index (inclusive). */
  readonly start: number
  /** Last rendered row index (exclusive). */
  readonly end: number
  /** Height of the spacer above the rendered rows. */
  readonly offsetTop: number
  /** Height of the spacer below the rendered rows. */
  readonly offsetBottom: number
  readonly totalHeight: number
}

/** Which rows to render for a scroll offset, with `overscan` extra rows on each side. */
export const windowRange = ({ total, scrollTop, viewportHeight, rowHeight, overscan = 3 }: WindowInput): RowWindow => {
  const totalHeight = total * rowHeight
  if (total <= 0 || rowHeight <= 0) return { start: 0, end: 0, offsetTop: 0, offsetBottom: 0, totalHeight: 0 }
  const maxTop = Math.max(0, totalHeight - viewportHeight)
  const top = Math.min(Math.max(0, scrollTop), maxTop)
  const first = Math.floor(top / rowHeight)
  const last = Math.ceil((top + viewportHeight) / rowHeight)
  const start = Math.max(0, first - overscan)
  const end = Math.min(total, last + overscan)
  return { start, end, offsetTop: start * rowHeight, offsetBottom: (total - end) * rowHeight, totalHeight }
}
