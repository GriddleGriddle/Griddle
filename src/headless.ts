import { Context, Effect, Layer, Ref, Stream, SubscriptionRef } from "effect"
import { composeFor, configPatch } from "./store.ts"
import type { HeadlessOptions } from "./store.ts"
import { createSelectorMemo, initialStateFor, notifyEvents, reduce, resolveView } from "./compose.ts"
import type { Row } from "./core/math.ts"
import { MISSING_DATA } from "./core/state.ts"
import type { Action, GriddleState } from "./core/state.ts"
import type { GriddleView } from "./plugin.ts"

export type { HeadlessOptions } from "./store.ts"
export { createGriddle } from "./store.ts"

export interface GriddleHandle {
  readonly state: SubscriptionRef.SubscriptionRef<GriddleState>
  /** Current plain-data view. */
  readonly view: Effect.Effect<GriddleView>
  /** Stream of views: the current one, then one per state or data change. */
  readonly changes: Stream.Stream<GriddleView>
  readonly dispatch: (action: Action) => Effect.Effect<void>
  readonly setData: (data: ReadonlyArray<Row> | null | undefined) => Effect.Effect<void>
  /** Core actions and plugin events as Effects: `yield* g.actions.setPage(2)`. */
  readonly actions: Readonly<Record<string, (...args: any[]) => Effect.Effect<void>>>
}

/** Effect API. Same pipeline as `createGriddle`, with state in a `SubscriptionRef`. */
export const make = (options: HeadlessOptions): Effect.Effect<GriddleHandle> =>
  Effect.gen(function*() {
    const composed = composeFor(options)
    const memo = createSelectorMemo()
    const data = yield* Ref.make<ReadonlyArray<Row>>(options.data ?? MISSING_DATA)
    const state = yield* SubscriptionRef.make(initialStateFor(composed, configPatch(options)))
    const viewOf = Effect.all([Ref.get(data), SubscriptionRef.get(state)]).pipe(
      Effect.map(([d, s]) => resolveView(composed, d, s, memo))
    )
    const dispatch = (action: Action) =>
      Effect.gen(function*() {
        const d = yield* Ref.get(data)
        yield* SubscriptionRef.update(state, (s) => {
          const next = reduce(composed, s, action, d, memo)
          notifyEvents(options.events, action, next)
          return next
        })
      })
    const setData = (d: ReadonlyArray<Row> | null | undefined) =>
      Ref.set(data, d ?? MISSING_DATA).pipe(Effect.andThen(SubscriptionRef.update(state, (s) => ({ ...s }))))
    return {
      state,
      view: viewOf,
      changes: SubscriptionRef.changes(state).pipe(
        Stream.mapEffect(() => viewOf)
      ),
      dispatch,
      setData,
      actions: Object.fromEntries(
        Object.entries(composed.events).map(([name, create]) => [name, (...args: any[]) => dispatch(create(...args))])
      )
    }
  })

/** The handle as a service, for apps that wire things with Layers. */
export class GriddleService extends Context.Service<GriddleService, GriddleHandle>()("griddle/Griddle") {
  static layer = (options: HeadlessOptions) => Layer.effect(GriddleService, make(options))
}
