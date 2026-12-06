import { describe, expect, it } from "vitest"
import { clampPage, filterRows, maxPage, paginate, sortRows, windowRange } from "../src/core/math.ts"

const rows = [
  { id: 1, name: "Cara", age: 31, team: "red" },
  { id: 2, name: "abe", age: 25, team: "blue" },
  { id: 3, name: "Bea", age: 25, team: "red" },
  { id: 4, name: "Dov", age: null, team: "blue" }
]

describe("sortRows", () => {
  it("sorts text case-insensitively and numerically, nulls last", () => {
    expect(sortRows(rows, [{ column: "name", direction: "asc" }]).map((r) => r.id)).toEqual([2, 3, 1, 4])
    expect(sortRows(rows, [{ column: "age", direction: "asc" }]).map((r) => r.id)).toEqual([2, 3, 1, 4])
    expect(sortRows(rows, [{ column: "age", direction: "desc" }]).map((r) => r.id)).toEqual([4, 1, 2, 3])
  })
  it("is stable and supports multiple columns", () => {
    expect(sortRows(rows, [{ column: "age", direction: "asc" }, { column: "name", direction: "desc" }]).map((r) => r.id))
      .toEqual([3, 2, 1, 4])
  })
  it("does not mutate", () => {
    const copy = [...rows]
    sortRows(rows, [{ column: "name", direction: "desc" }])
    expect(rows).toEqual(copy)
  })
})

describe("filterRows", () => {
  it("text filter matches any filterable column, case-insensitively", () => {
    expect(filterRows(rows, "RED").map((r) => r.id)).toEqual([1, 3])
    expect(filterRows(rows, "red", (c) => c !== "team")).toEqual([])
  })
  it("object filter requires every column; function filter is a predicate", () => {
    expect(filterRows(rows, { team: "blue", name: "a" }).map((r) => r.id)).toEqual([2])
    expect(filterRows(rows, (r) => (r["age"] as number) > 26).map((r) => r.id)).toEqual([1])
  })
  it("empty filter returns the input", () => {
    expect(filterRows(rows, "")).toBe(rows)
  })
})

describe("pagination", () => {
  it("maxPage is at least 1 for empty and partial pages", () => {
    expect(maxPage(0, 10)).toBe(1)
    expect(maxPage(3, 10)).toBe(1)
    expect(maxPage(10, 10)).toBe(1)
    expect(maxPage(11, 10)).toBe(2)
    expect(maxPage(5, 0)).toBe(1)
  })
  it("paginate is 1-based and clamps", () => {
    const xs = [1, 2, 3, 4, 5]
    expect(paginate(xs, 1, 2)).toEqual([1, 2])
    expect(paginate(xs, 3, 2)).toEqual([5])
    expect(paginate(xs, 99, 2)).toEqual([5])
    expect(paginate(xs, 0, 2)).toEqual([1, 2])
    expect(paginate(xs, 1, 0)).toEqual(xs)
  })
  it("clampPage", () => {
    expect(clampPage(-3, 4)).toBe(1)
    expect(clampPage(9, 4)).toBe(4)
    expect(clampPage(Number.NaN, 4)).toBe(1)
  })
})

describe("windowRange", () => {
  const base = { total: 1000, viewportHeight: 100, rowHeight: 10, overscan: 2 }
  it("top of list", () => {
    expect(windowRange({ ...base, scrollTop: 0 })).toEqual({
      start: 0, end: 12, offsetTop: 0, offsetBottom: 9880, totalHeight: 10000
    })
  })
  it("middle: overscan on both sides, spacers account for every hidden row", () => {
    const w = windowRange({ ...base, scrollTop: 500 })
    expect(w.start).toBe(48)
    expect(w.end).toBe(62)
    expect(w.offsetTop + (w.end - w.start) * 10 + w.offsetBottom).toBe(w.totalHeight)
  })
  it("clamps past the end", () => {
    const w = windowRange({ ...base, scrollTop: 99999 })
    expect(w.end).toBe(1000)
    expect(w.offsetBottom).toBe(0)
  })
  it("handles empty and zero row height", () => {
    expect(windowRange({ ...base, total: 0, scrollTop: 0 }).end).toBe(0)
    expect(windowRange({ ...base, rowHeight: 0, scrollTop: 0 }).totalHeight).toBe(0)
  })
})
