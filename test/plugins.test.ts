import { describe, expect, it } from "vitest"
import { composePlugins, initialStateFor, reduce, resolveView } from "../src/compose.ts"
import { LocalPlugin } from "../src/plugins/local.ts"
import { VirtualScrollPlugin } from "../src/plugins/virtual.ts"
import { createGriddle } from "../src/store.ts"
import type { GriddlePlugin } from "../src/plugin.ts"

const data = [{ id: 1, n: "a" }, { id: 2, n: "b" }, { id: 3, n: "c" }]

describe("plugin composition", () => {
  it("composes in order: later components win, styles join, events union", () => {
    const A: GriddlePlugin = { components: { Cell: () => "A" }, styles: { Table: "a" }, events: { hi: () => ({ type: "HI" }) } }
    const B: GriddlePlugin = { components: { Cell: () => "B" }, styles: { Table: "b" }, events: { bye: () => ({ type: "BYE" }) } }
    const c = composePlugins([A, B])
    expect(c.components.Cell({}, {} as any)).toBe("B")
    expect(c.styles["Table"]).toBe("a b")
    expect(Object.keys(c.events)).toEqual(expect.arrayContaining(["hi", "bye", "setPage"]))
  })

  it("accepts plugin factories as well as objects", () => {
    const c = composePlugins([() => ({ name: "x", styles: { Row: "x" } }), { styles: { Row: "y" } }])
    expect(c.styles["Row"]).toBe("x y")
    expect(c.plugins.map((p) => p.name)).toEqual(["core", "x", undefined])
  })

  it("merges initialState and settings across plugins", () => {
    const c = composePlugins([
      { initialState: { pageSize: 7, settings: { a: 1 } } },
      { initialState: { settings: { b: 2 } } }
    ])
    expect(c.initialState.pageSize).toBe(7)
    expect(c.initialState.settings).toEqual({ a: 1, b: 2 })
  })

  it("reducers: a later plugin overrides one and can call the earlier one via base", () => {
    const logged: string[] = []
    const P: GriddlePlugin = {
      reducers: {
        GRIDDLE_SET_PAGE_SIZE: (state, payload, env) => {
          logged.push("override")
          return { ...env.base(state, payload), settings: { ...state.settings, touched: true } }
        },
        CUSTOM_PING: (state) => ({ ...state, settings: { ...state.settings, pinged: true } })
      }
    }
    const c = composePlugins([LocalPlugin(), P])
    const s0 = initialStateFor(c)
    const s1 = reduce(c, s0, { type: "GRIDDLE_SET_PAGE_SIZE", payload: { pageSize: 2 } }, data)
    expect(logged).toEqual(["override"])
    expect(s1.pageSize).toBe(2)
    expect(s1.settings["touched"]).toBe(true)
    expect(reduce(c, s0, { type: "CUSTOM_PING" }, data).settings["pinged"]).toBe(true)
    expect(reduce(c, s0, { type: "UNKNOWN" }, data)).toBe(s0)
  })

  it("selectors: override changes downstream selectors, base() reaches the previous one", () => {
    const Reverse: GriddlePlugin = { selectors: { sortedData: (_c, _s, base) => [...base()].reverse() } }
    const g = createGriddle({ data, pageSize: 2, plugins: [Reverse] })
    expect(g.getView().rows.map((r) => r.data["id"])).toEqual([3, 2])
    expect(g.getView().pagination.total).toBe(3)
  })

  it("plugins contribute events that become handlers", () => {
    const P: GriddlePlugin = {
      events: { pin: (id: number) => ({ type: "PIN", payload: { id } }) },
      reducers: { PIN: (s, { id }) => ({ ...s, settings: { ...s.settings, pinned: id } }) }
    }
    const g = createGriddle({ data, plugins: [P] })
    g.handlers.pin!(2)
    expect(g.getState().settings["pinned"]).toBe(2)
  })

  it("without LocalPlugin the base is a pass-through (v1 remote data)", () => {
    const c = composePlugins([])
    const v = resolveView(c, data, initialStateFor(c, { pageSize: 1, filter: "zzz" }))
    expect(v.rows).toHaveLength(3)
  })
})

describe("VirtualScrollPlugin (ported v1 position plugin)", () => {
  it("validates config with Schema", () => {
    expect(() => VirtualScrollPlugin({ rowHeight: "tall" as any, viewportHeight: 1 })).toThrow()
  })
  it("turns on windowing via initial state", () => {
    const g = createGriddle({ data, plugins: [VirtualScrollPlugin({ rowHeight: 10, viewportHeight: 20, overscan: 0 })] })
    expect(g.getView().window).toMatchObject({ start: 0, end: 2 })
  })
})
