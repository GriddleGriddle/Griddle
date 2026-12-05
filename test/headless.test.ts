import { Effect, Stream } from "effect"
import { describe, expect, it } from "vitest"
import { VirtualScrollPlugin } from "../src/plugins/virtual.ts"
import { createGriddle } from "../src/store.ts"
import { make } from "../src/headless.ts"

const data = Array.from({ length: 25 }, (_, i) => ({
  id: i + 1,
  name: `user-${String(i + 1).padStart(2, "0")}`,
  team: i % 2 === 0 ? "red" : "blue"
}))

describe("createGriddle (sync)", () => {
  it("pages client-side and returns plain data", () => {
    const g = createGriddle({ data, pageSize: 10 })
    let v = g.getView()
    expect(v.rows).toHaveLength(10)
    expect(v.pagination).toMatchObject({ page: 1, maxPage: 3, total: 25, hasNext: true, hasPrevious: false })
    expect(v.columns.map((c) => c.id)).toEqual(["id", "name", "team"])
    g.handlers.nextPage!()
    g.handlers.nextPage!()
    g.handlers.nextPage!()
    v = g.getView()
    expect(v.pagination).toMatchObject({ page: 3, hasNext: false })
    expect(v.rows.map((r) => r.data["id"])).toEqual([21, 22, 23, 24, 25])
  })

  it("filter resets to page 1 and recomputes maxPage", () => {
    const g = createGriddle({ data, pageSize: 5 })
    g.handlers.setPage!(4)
    g.handlers.setFilter!("red")
    const v = g.getView()
    expect(v.pagination).toMatchObject({ page: 1, total: 13, maxPage: 3 })
    expect(v.rows.every((r) => r.data["team"] === "red")).toBe(true)
  })

  it("toggleSort cycles asc → desc → off, and sorts before paging", () => {
    const g = createGriddle({ data, pageSize: 3 })
    g.handlers.toggleSort!("name")
    g.handlers.toggleSort!("name")
    expect(g.getView().rows.map((r) => r.data["id"])).toEqual([25, 24, 23])
    expect(g.getView().columns.find((c) => c.id === "name")?.sortDirection).toBe("desc")
    g.handlers.toggleSort!("name")
    expect(g.getView().columns.find((c) => c.id === "name")?.sortDirection).toBeNull()
  })

  it("hides columns and notifies subscribers", () => {
    const g = createGriddle({ data, pageSize: 5 })
    const seen: number[] = []
    const off = g.subscribe((v) => seen.push(v.columns.length))
    g.handlers.toggleColumn!("team")
    off()
    g.handlers.toggleColumn!("name")
    expect(seen).toEqual([2])
    expect(g.getView().columns.map((c) => c.id)).toEqual(["id"])
  })

  it("setData re-runs the pipeline; page is clamped on read", () => {
    const g = createGriddle({ data, pageSize: 10, page: 3 })
    g.setData(data.slice(0, 5))
    expect(g.getView().pagination).toMatchObject({ page: 1, maxPage: 1 })
  })

  it("local:false treats data as the finished page", () => {
    const g = createGriddle({ data: data.slice(0, 4), pageSize: 2, local: false })
    expect(g.getView().rows).toHaveLength(4)
    expect(g.getView().pagination.maxPage).toBe(1)
  })

  it("windows rows from scroll offset", () => {
    const g = createGriddle({ data, pageSize: 0, rowHeight: 10, viewportHeight: 50, overscan: 1 })
    expect(g.getView().window).toMatchObject({ start: 0, end: 6 })
    g.handlers.scrolled!(100)
    const v = g.getView()
    expect(v.window).toMatchObject({ start: 9, end: 16, offsetTop: 90 })
    expect(v.rows.map((r) => r.index)).toEqual([9, 10, 11, 12, 13, 14, 15])
  })
})

describe("Effect API", () => {
  it("dispatches, reads the view and streams changes", async () => {
    const result = await Effect.runPromise(Effect.gen(function*() {
      const g = yield* make({ data, pageSize: 10, plugins: [VirtualScrollPlugin({ rowHeight: 20, viewportHeight: 100 })] })
      yield* g.actions.setPage!(2)
      const view = yield* g.view
      yield* g.actions.toggleSort!("name")
      const after = yield* g.view
      const first = yield* Stream.runHead(g.changes).pipe(Effect.map((o) => (o as any)._tag === "Some" ? (o as any).value.pagination.page : (o as any)?.pagination?.page))
      return { page: view.pagination.page, rows: view.rows.length, win: view.window?.end, sorted: after.columns[1]?.sortDirection, first }
    }))
    expect(result.page).toBe(2)
    expect(result.win).toBe(8)
    expect(result.rows).toBe(8)
    expect(result.sorted).toBe("asc")
    expect(result.first).toBe(2) // sorting keeps the page, like v1; changes starts with the current view
  })
})
