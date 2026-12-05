import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { makeGriddle } from "griddle-effect"
import { makePeople } from "../data.ts"

const Inner = makeGriddle({ name: "LoadingInner" })
const rows = makePeople(24)
const Msg = UiSchema.TaggedEnum({ Load: {}, Clear: {} })

// `data: null` (or undefined) means "not here yet": the grid shows its Loading component.
export const Grid = Html.component({
  name: "LoadingDemo",
  props: Schema.Struct({}),
  model: Schema.Struct({ loaded: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ loaded: false }),
  update: { Load: ($) => $.set({ loaded: true }), Clear: ($) => $.set({ loaded: false }) },
  view: (h, model) =>
    h.div.children(
      h.div.class("demo-actions").children(
        h.button.attr("type", "button").class("demo-btn").on("click", Msg.Load()).children("Load data"),
        h.button.attr("type", "button").class("demo-btn").on("click", Msg.Clear()).children("Clear data")
      ),
      Inner(h, { key: "grid", props: { data: model.loaded ? rows : null, config: { pageSize: 6 } } })
    )
})
export const props = {}
