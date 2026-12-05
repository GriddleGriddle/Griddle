import { UiSchema, View } from "effect/ui"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { composePlugins, initialStateFor, memoFor, notifyEvents, reduce, resolveSelectors } from "../compose.ts"
import type { GriddleEvents } from "../compose.ts"
import { DefinitionPlugin } from "../definition.ts"
import type { RowDefinitionInput } from "../definition.ts"
import { configPatch } from "../store.ts"
import { LocalPlugin } from "../plugins/local.ts"
import { ActionSchema, GriddleConfig, GriddleState, MISSING_DATA, Rows } from "../core/state.ts"
import type { Action } from "../core/state.ts"
import type { ComponentContext, ComponentName, PluginInput } from "../plugin.ts"
import { DefaultComponents } from "./components.ts"

export const GriddleMessage = UiSchema.TaggedEnum({ Dispatched: { action: ActionSchema } })

export const GriddleProps = Schema.Struct({
  /** `null` or missing means the data has not arrived: the grid shows its Loading component. */
  data: Schema.optional(Schema.NullOr(Rows)),
  config: Schema.optional(GriddleConfig)
})

export interface GriddleOptions {
  /** v1-style: later plugins override earlier ones. */
  readonly plugins?: ReadonlyArray<PluginInput>
  /** `false` for server-side data; skips LocalPlugin. */
  readonly local?: boolean
  readonly name?: string
  /** v1's `RowDefinition` / `ColumnDefinition`: declarative columns, rowKey, custom cells, sort methods. */
  readonly definition?: RowDefinitionInput
  /** v1's `events`: callbacks fired after filter, sort and paging actions. */
  readonly events?: GriddleEvents
}

/**
 * Build a Griddle Effect UI component. Plugins are chosen here, data and config
 * come in as props:
 *
 *     const Grid = makeGriddle({ plugins: [VirtualScrollPlugin({ rowHeight: 28, viewportHeight: 280 })] })
 *     Grid(h, { props: { data } })
 */
export const makeGriddle = (options: GriddleOptions = {}) => {
  const composed = composePlugins([
    DefaultComponents,
    ...(options.local === false ? [] : [LocalPlugin()]),
    ...(options.definition ? [DefinitionPlugin(options.definition)] : []),
    ...(options.plugins ?? [])
  ])
  const msg = Object.fromEntries(
    Object.entries(composed.events).map(([name, create]) => [
      name,
      (...args: any[]) => GriddleMessage.Dispatched({ action: create(...args) })
    ])
  )
  const cls = (name: string, ...extra: Array<string | undefined>) =>
    [`griddle-${name}`, composed.styles[name], ...extra].filter(Boolean).join(" ")

  return Html.component({
    name: options.name ?? "Griddle",
    props: GriddleProps,
    model: GriddleState,
    message: GriddleMessage
  }).make({
    init: ($) => initialStateFor(composed, configPatch($.props.config ?? {})),
    update: {
      Dispatched: ($, { action }) => {
        const data = $.props.data ?? MISSING_DATA
        const next = reduce(composed, $.model, action as Action, data, memoFor(composed, data))
        notifyEvents(options.events, action as Action, next)
        return $.set(next)
      }
    },
    view: (h, model) => {
      const data = h.props.data ?? MISSING_DATA
      const sel = resolveSelectors(composed, data, model, memoFor(composed, data))
      const ctx: ComponentContext = {
        view: sel.view,
        sel,
        msg,
        cls,
        components: composed.components as Record<ComponentName, any>
      }
      // Plugin components are typed loosely (`ComponentImpl` returns `any`), which would
      // otherwise make the grid's requirements `any` and break `Layer.launch(...)` in apps.
      // Griddle's components need no services, so pin the view to `R = never`.
      const layout: View.Content<typeof GriddleMessage.Type, never> = composed.components.Layout(h, ctx)
      return layout
    }
  })
}

/** Default Griddle: client-side sort / filter / paging with the default components. */
export const Griddle = makeGriddle()
