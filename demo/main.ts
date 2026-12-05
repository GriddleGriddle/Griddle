import { Html, BrowserHost } from "effect/ui/html"
import { Effect, Layer, Schema } from "effect"
import { makeGriddle, VirtualScrollPlugin, Griddle } from "../src/index.ts"
import type { GriddlePlugin } from "../src/index.ts"

const teams = ["red", "blue", "green", "gold"]
const people = Array.from({ length: 10_000 }, (_, i) => ({
  id: i + 1,
  name: `user-${String(i + 1).padStart(5, "0")}`,
  team: teams[i % teams.length]!,
  score: (i * 7919) % 1000
}))

// A tiny user plugin: tint high scores and add a style, to show plugins=[...] in action.
const HighScore: GriddlePlugin = {
  name: "high-score",
  styles: { Table: "demo-table" },
  components: {
    Cell: (h, { value, column, cls }) =>
      h.td.class(cls("Cell"), column.id === "score" && Number(value) > 900 ? "hot" : "").attr("data-column", column.id)
        .children(value === undefined ? "" : String(value))
  }
}

const Virtual = makeGriddle({
  name: "VirtualGriddle",
  plugins: [VirtualScrollPlugin({ rowHeight: 28, viewportHeight: 280, overscan: 4 }), HighScore]
})
const Paged = makeGriddle({ name: "PagedGriddle", plugins: [HighScore] })

const Demo = Html.component({ name: "Demo", props: Schema.Struct({}), model: Schema.Struct({}), message: Schema.Never }).make({
  init: () => ({}),
  update: () => { throw new Error("no messages") },
  view: (h) =>
    h.main.class("demo").children(
      h.h1("Griddle · Effect UI"),
      h.p.class("sub").children("Paged: client-side sort/filter/page via LocalPlugin. Below: 10,000 rows, virtual scroll plugin (only a window is in the DOM)."),
      h.section.children(h.h2("Paged"), Paged(h, { key: "paged", props: { data: people.slice(0, 200), config: { pageSize: 8 } } })),
      h.section.children(h.h2("Virtual · 10,000 rows"), Virtual(h, { key: "virtual", props: { data: people, config: { pageSize: 0 } } }))
    )
})
void Griddle

const Main = BrowserHost.mount(Demo, {}, document.getElementById("app")!)
Layer.launch(Main as Layer.Layer<never>).pipe(Effect.runFork)
