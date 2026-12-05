// @vitest-environment happy-dom
import { Html } from "effect/ui/html"
import { HtmlLocator, HtmlScene } from "effect/ui/html/testing"
import { Locator } from "effect/ui/testing"
import { Effect } from "effect"
import { describe, expect, it } from "vitest"
import { Griddle, makeGriddle } from "../src/index.ts"
import { VirtualScrollPlugin } from "../src/plugins/virtual.ts"

const data = Array.from({ length: 12 }, (_, i) => ({ id: i + 1, name: `user-${String(i + 1).padStart(2, "0")}`, team: i % 2 ? "blue" : "red" }))
const config = { pageSize: 5 }

describe("Griddle renderer", () => {
  it("renders the default table and pages", async () => {
    await Effect.runPromise(Effect.scoped(Effect.gen(function*() {
      const s = yield* HtmlScene.make(Griddle, { data, config })
      s.expect(Locator.text("user-01")).toExist()
      s.expect(Locator.text(" of 3")).toExist()
      s.click(HtmlLocator.role("button", { name: "Next" }))
      s.expect(Locator.text("user-06")).toExist()
      s.expect(HtmlLocator.role("combobox", { name: "Page" })).toHaveValue("2")
    })))
  })

  it("sorts from a header click", async () => {
    await Effect.runPromise(Effect.scoped(Effect.gen(function*() {
      const s = yield* HtmlScene.make(Griddle, { data, config })
      s.click(HtmlLocator.role("button", { name: "name" }))
      s.click(HtmlLocator.role("button", { name: /name/ }))
      s.expect(Locator.text("user-12")).toExist()
    })))
  })

  it("a plugin overrides a component and adds a style", async () => {
    const Custom = makeGriddle({
      name: "CustomGriddle",
      plugins: [{
        styles: { Cell: "fancy" },
        components: {
          NoResults: (h) => h.p.children("Nothing here"),
          Cell: (h, { value, cls }) => h.td.class(cls("Cell")).children(`«${String(value)}»`)
        }
      }]
    })
    await Effect.runPromise(Effect.scoped(Effect.gen(function*() {
      const s = yield* HtmlScene.make(Custom, { data: data.slice(0, 2), config })
      s.expect(Locator.text("«user-01»")).toExist()
    })))
  })

  it("virtual scroll plugin renders only a window", async () => {
    const V = makeGriddle({ name: "VirtualGriddle", plugins: [VirtualScrollPlugin({ rowHeight: 20, viewportHeight: 100, overscan: 0 })] })
    await Effect.runPromise(Effect.scoped(Effect.gen(function*() {
      const s = yield* HtmlScene.make(V, { data: Array.from({ length: 500 }, (_, i) => ({ id: i, name: `row-${i}` })), config: { pageSize: 0 } })
      s.expect(Locator.text("row-0")).toExist()
      s.expect(Locator.text("row-400")).toBeAbsent()
    })))
  })

  it("virtual mode renders rows through a Row override", async () => {
    const V = makeGriddle({
      name: "VirtualRowGriddle",
      plugins: [
        VirtualScrollPlugin({ rowHeight: 20, viewportHeight: 100, overscan: 0 }),
        {
          components: {
            Row: (h, ctx) =>
              h.tr.class(ctx.cls("Row")).attr("data-custom-row", ctx.row.key).children(
                h.td.attr("data-column", "name").children(`custom:${String(ctx.row.data["name"])}`)
              )
          }
        }
      ]
    })
    await Effect.runPromise(Effect.scoped(Effect.gen(function*() {
      const s = yield* HtmlScene.make(V, { data: Array.from({ length: 500 }, (_, i) => ({ id: i, name: `row-${i}` })), config: { pageSize: 0 } })
      s.expect(Locator.text("custom:row-0")).toExist()
      s.expect(Locator.text("custom:row-400")).toBeAbsent()
    })))
  })
})
