import { describe, expect, it } from "vitest"
import { composeFor, createGriddle, resolveView } from "../src/index.ts"
import type { GriddlePlugin } from "../src/index.ts"

const data = Array.from({ length: 300 }, (_, i) => ({ id: i + 1, name: `user-${String(i + 1).padStart(3, "0")}`, score: (i * 37) % 101 }))
const stages = ["filteredData", "sortedData", "pageData", "visibleRows"] as const

const counted = () => {
  const counts = Object.fromEntries(stages.map((s) => [s, 0])) as Record<(typeof stages)[number], number>
  const plugin: GriddlePlugin = {
    selectors: Object.fromEntries(stages.map((s) => [s, (_c: unknown, _s: unknown, base: () => unknown) => { counts[s]++; return base() }])),
    selectorDeps: Object.fromEntries(stages.map((s) => [s, "inherit" as const]))
  }
  const reset = () => stages.forEach((s) => { counts[s] = 0 })
  return { counts, plugin, reset }
}

describe("memoized pipeline", () => {
  it("a sort change does not refilter", () => {
    const c = counted()
    const g = createGriddle({ data, pageSize: 10, filter: "user-0", plugins: [c.plugin] })
    g.getView()
    c.reset()
    g.handlers.toggleSort!("score")
    g.getView()
    expect(c.counts.filteredData).toBe(0)
    expect(c.counts.sortedData).toBe(1)
  })

  it("a page change reruns only the page slice", () => {
    const c = counted()
    const g = createGriddle({ data, pageSize: 10, filter: "user-0", sort: [{ column: "score", direction: "asc" }], plugins: [c.plugin] })
    g.getView()
    c.reset()
    g.handlers.nextPage!()
    g.getView()
    expect(c.counts).toMatchObject({ filteredData: 0, sortedData: 0, pageData: 1 })
  })

  it("a scroll tick reruns only the window", () => {
    const c = counted()
    const g = createGriddle({ data, pageSize: 0, rowHeight: 20, viewportHeight: 100, plugins: [c.plugin] })
    g.getView()
    c.reset()
    g.handlers.scrolled!(400)
    g.getView()
    expect(c.counts).toMatchObject({ filteredData: 0, sortedData: 0, pageData: 0, visibleRows: 1 })
  })

  it("a filter change and new data rerun every stage", () => {
    const c = counted()
    const g = createGriddle({ data, pageSize: 10, plugins: [c.plugin] })
    g.getView()
    c.reset()
    g.handlers.setFilter!("user-01")
    g.getView()
    expect(c.counts).toMatchObject({ filteredData: 1, sortedData: 1, pageData: 1 })
    c.reset()
    g.setData(data.slice(0, 50))
    g.getView()
    expect(c.counts).toMatchObject({ filteredData: 1, sortedData: 1, pageData: 1 })
  })

  it("an unchanged state reuses every stage", () => {
    const c = counted()
    const g = createGriddle({ data, pageSize: 10, plugins: [c.plugin] })
    g.getView()
    c.reset()
    g.getView()
    expect(Object.values(c.counts)).toEqual([0, 0, 0, 0])
  })

  it("a selector override without deps is never memoized, and results stay right", () => {
    let runs = 0
    const reverse: GriddlePlugin = {
      selectors: { sortedData: (_c, s) => { runs++; return [...s.filteredData].reverse() } }
    }
    const g = createGriddle({ data, pageSize: 3, plugins: [reverse] })
    g.getView()
    g.getView()
    expect(runs).toBeGreaterThanOrEqual(2)
    expect(g.getView().rows.map((r) => r.data["id"])).toEqual([300, 299, 298])
  })

  it("matches an unmemoized pipeline over a mixed sequence of actions", () => {
    const options = { data, pageSize: 7, rowHeight: 20, viewportHeight: 100 }
    const g = createGriddle(options)
    const composed = composeFor({})
    const steps: Array<(h: NonNullable<typeof g.handlers>) => void> = [
      (h) => h.setFilter!("user-02"),
      (h) => h.toggleSort!("score"),
      (h) => h.nextPage!(),
      (h) => h.nextPage!(),
      (h) => h.scrolled!(60),
      (h) => h.toggleSort!("score"),
      (h) => h.toggleColumn!("name"),
      (h) => h.setPageSize!(4),
      (h) => h.setFilter!(""),
      (h) => h.previousPage!(),
      (h) => h.scrolled!(0)
    ]
    for (const step of steps) {
      step(g.handlers)
      const fresh = resolveView(composed, data, g.getState())
      expect(g.getView()).toEqual(fresh)
    }
  })
})
