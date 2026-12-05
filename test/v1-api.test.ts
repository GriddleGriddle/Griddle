// @vitest-environment happy-dom
import { HtmlLocator, HtmlScene } from "effect/ui/html/testing"
import { Locator } from "effect/ui/testing"
import { Effect } from "effect"
import { describe, expect, it } from "vitest"
import { ColumnDefinition, createGriddle, Griddle, makeGriddle, RowDefinition } from "../src/index.ts"
import { VirtualScrollPlugin } from "../src/plugins/virtual.ts"

const data = Array.from({ length: 12 }, (_, i) => ({ id: i + 1, name: `user-${String(i + 1).padStart(2, "0")}`, team: i % 2 ? "blue" : "red" }))
const run = <A>(f: Effect.Effect<A, any, any>) => Effect.runPromise(Effect.scoped(f) as Effect.Effect<A>)

describe("page dropdown and page size", () => {
  it("the page dropdown jumps to a page", () =>
    run(Effect.gen(function*() {
      const s = yield* HtmlScene.make(Griddle, { data, config: { pageSize: 5 } })
      s.change(HtmlLocator.role("combobox", { name: "Page" }), "3")
      s.expect(Locator.text("user-11")).toExist()
      s.expect(Locator.text("user-01")).toBeAbsent()
      s.expect(HtmlLocator.role("combobox", { name: "Page" })).toHaveValue("3")
    })))

  it("the settings panel changes the page size", () =>
    run(Effect.gen(function*() {
      const s = yield* HtmlScene.make(Griddle, { data, config: { pageSize: 5 } })
      s.click(HtmlLocator.role("button", { name: "Settings" }))
      s.change(HtmlLocator.role("spinbutton", { name: "Rows per page" }), "6")
      s.expect(Locator.text("user-06")).toExist()
      s.expect(Locator.text("user-07")).toBeAbsent()
      s.expect(Locator.text(" of 2")).toExist()
    })))
})

describe("enableSettings, text, loading", () => {
  it("enableSettings: false removes the toggle", () =>
    run(Effect.gen(function*() {
      const s = yield* HtmlScene.make(Griddle, { data, config: { enableSettings: false } })
      s.expect(HtmlLocator.role("button", { name: "Settings" })).toBeAbsent()
    })))

  it("text overrides replace the default labels", () =>
    run(Effect.gen(function*() {
      const s = yield* HtmlScene.make(Griddle, {
        data,
        config: { pageSize: 5, text: { settingsToggle: "Options", next: "Later", previous: "Earlier", filterPlaceholder: "Search" } }
      })
      s.expect(HtmlLocator.role("button", { name: "Options" })).toExist()
      s.expect(HtmlLocator.role("button", { name: "Later" })).toExist()
      s.expect(HtmlLocator.role("button", { name: "Earlier" })).toExist()
      s.expect(HtmlLocator.placeholder("Search")).toExist()
    })))

  it("missing data shows Loading, empty data shows No results", () =>
    run(Effect.gen(function*() {
      const s = yield* HtmlScene.make(Griddle, { data: null })
      s.expect(Locator.text("Loading...")).toExist()
      s.expect(Locator.text("No results")).toBeAbsent()
      const e = yield* HtmlScene.make(Griddle, { data: [] })
      e.expect(Locator.text("No results")).toExist()
      e.expect(Locator.text("Loading...")).toBeAbsent()
    })))

  it("headless: null data is loading, then data arrives", () => {
    const g = createGriddle({ data: null })
    expect(g.getView().loading).toBe(true)
    g.setData(data)
    expect(g.getView().loading).toBe(false)
    expect(g.getView().rows.length).toBe(10)
  })
})

describe("rowKey", () => {
  it("rows are keyed by the named property", () => {
    const g = createGriddle({ data: data.map((d) => ({ ...d, uid: `u${d.id}` })), rowKey: "uid" })
    expect(g.getView().rows.map((r) => r.key).slice(0, 2)).toEqual(["u1", "u2"])
  })
  it("a row without the property throws a clear error", () => {
    const g = createGriddle({ data: [{ id: 1 }], rowKey: "uid" })
    expect(() => g.getView()).toThrow(/rowKey property 'uid' does not exist/)
  })
  it("RowDefinition rowKey is applied in the UI", () =>
    run(Effect.gen(function*() {
      const G = makeGriddle({ name: "KeyGriddle", definition: RowDefinition({ rowKey: "name" }) })
      const s = yield* HtmlScene.make(G, { data: data.slice(0, 2) })
      s.expect(Locator.attr("data-row", "user-01")).toExist()
    })))
})

describe("RowDefinition and ColumnDefinition", () => {
  const definition = RowDefinition({
    rowKey: "id",
    cssClassName: ({ rowData }) => (rowData["team"] === "red" ? "is-red" : "is-blue"),
    columns: [
      ColumnDefinition({ id: "name", title: "User", order: 2, cssClassName: "name-cell", headerCssClassName: "name-head" }),
      ColumnDefinition({
        id: "team",
        order: 1,
        extraData: { red: "R", blue: "B" },
        customComponent: (h, { value, extraData }) => h.strong.children(`team:${(extraData as Record<string, string>)[String(value)]}`)
      }),
      ColumnDefinition({ id: "id", visible: false })
    ]
  })
  const G = makeGriddle({ name: "DefinedGriddle", definition })

  it("titles, order and visibility come from the definition", () =>
    run(Effect.gen(function*() {
      const s = yield* HtmlScene.make(G, { data: data.slice(0, 2) })
      const heads = ["team", "User"]
      for (const name of heads) s.expect(Locator.attr("data-column", name === "User" ? "name" : name).pipe(Locator.and(Locator.tag("th")))).toExist()
      s.expect(Locator.attr("data-column", "id")).toBeAbsent()
      s.expect(Locator.text("User")).toExist()
    })))

  it("customComponent renders inside the cell with extraData", () =>
    run(Effect.gen(function*() {
      const s = yield* HtmlScene.make(G, { data: data.slice(0, 2) })
      s.expect(Locator.text("team:R")).toExist()
      s.expect(Locator.text("team:B")).toExist()
    })))

  it("cssClassName applies to cells, headers and rows", () =>
    run(Effect.gen(function*() {
      const s = yield* HtmlScene.make(G, { data: data.slice(0, 2) })
      s.expect(Locator.className("name-cell")).toExist()
      s.expect(Locator.className("name-head")).toExist()
      s.expect(Locator.className("is-red")).toExist()
      s.expect(Locator.className("is-blue")).toExist()
    })))

  it("custom cells also render in virtual mode", () =>
    run(Effect.gen(function*() {
      const V = makeGriddle({ name: "DefinedVirtual", definition, plugins: [VirtualScrollPlugin({ rowHeight: 20, viewportHeight: 100, overscan: 0 })] })
      const s = yield* HtmlScene.make(V, { data: Array.from({ length: 500 }, (_, i) => ({ id: i, name: `r${i}`, team: "red" })), config: { pageSize: 0 } })
      s.expect(Locator.text("team:R")).toExist()
      s.expect(Locator.className("is-red")).toExist()
    })))

  it("sortMethod controls how a column sorts (headless)", () => {
    const g = createGriddle({
      data: [{ id: 1, w: "ccc" }, { id: 2, w: "a" }, { id: 3, w: "bb" }],
      definition: RowDefinition({ columns: [ColumnDefinition({ id: "w", sortMethod: (a, b) => String(a).length - String(b).length })] })
    })
    g.handlers.toggleSort!("w")
    expect(g.getView().rows.map((r) => r.data["w"])).toEqual(["a", "bb", "ccc"])
    g.handlers.toggleSort!("w")
    expect(g.getView().rows.map((r) => r.data["w"])).toEqual(["ccc", "bb", "a"])
  })

  it("sortable: false on a definition removes the sort button", () =>
    run(Effect.gen(function*() {
      const Gs = makeGriddle({ name: "NoSort", definition: RowDefinition({ columns: [ColumnDefinition({ id: "name", sortable: false }), ColumnDefinition({ id: "team" })] }) })
      const s = yield* HtmlScene.make(Gs, { data: data.slice(0, 2) })
      s.expect(HtmlLocator.role("button", { name: "name" })).toBeAbsent()
      s.expect(HtmlLocator.role("button", { name: "team" })).toExist()
    })))
})

describe("events", () => {
  it("fire after filter, sort and paging (UI)", () =>
    run(Effect.gen(function*() {
      const log: string[] = []
      const G = makeGriddle({
        name: "EventGriddle",
        events: {
          onFilter: (f) => log.push(`filter:${f}`),
          onSort: (s) => log.push(`sort:${s.map((x) => `${x.column}-${x.direction}`).join(",")}`),
          onNext: (p) => log.push(`next:${p}`),
          onPrevious: (p) => log.push(`prev:${p}`),
          onGetPage: (p) => log.push(`page:${p}`)
        }
      })
      const s = yield* HtmlScene.make(G, { data, config: { pageSize: 5 } })
      s.click(HtmlLocator.role("button", { name: "Next" }))
      s.click(HtmlLocator.role("button", { name: "Previous" }))
      s.change(HtmlLocator.role("combobox", { name: "Page" }), "3")
      s.click(HtmlLocator.role("button", { name: "name" }))
      s.type(HtmlLocator.role("searchbox", { name: "Filter" }), "user-1")
      expect(log).toEqual(["next:2", "prev:1", "page:3", "sort:name-asc", "filter:user-1"])
    })))

  it("fire from the headless store", () => {
    const log: string[] = []
    const g = createGriddle({ data, pageSize: 5, events: { onNext: (p) => log.push(`next:${p}`), onFilter: (f) => log.push(`f:${f}`) } })
    g.handlers.nextPage!()
    g.handlers.setFilter!("x")
    expect(log).toEqual(["next:2", "f:x"])
  })
})
