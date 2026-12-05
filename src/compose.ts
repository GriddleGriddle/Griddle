import { Context, Layer } from "effect"
import * as A from "./core/actions.ts"
import { CorePlugin } from "./core/plugin.ts"
import { defaultState } from "./core/state.ts"
import type { Action, GriddleState } from "./core/state.ts"
import type { Row } from "./core/math.ts"
import type {
  ComponentImpl, ComponentName, ComposedPlugins, GriddlePlugin, PluginInput, Reducer, SelectorDeps, SelectorImpl, Selectors
} from "./plugin.ts"

const resolvePlugin = (p: PluginInput): GriddlePlugin => (typeof p === "function" ? p() : p)

/**
 * Compose plugins in order. The core plugin always goes first, so user plugins
 * layer over it: later components/reducers/selectors win, styles are joined,
 * settings are merged, events are unioned.
 */
export const composePlugins = (inputs: ReadonlyArray<PluginInput> = []): ComposedPlugins => {
  const plugins = [CorePlugin, ...inputs.map(resolvePlugin)]
  const components: Partial<Record<ComponentName, ComponentImpl>> = {}
  const styleParts: Record<string, string[]> = {}
  const reducers: Record<string, Reducer> = {}
  const selectors: Record<string, SelectorImpl> = {}
  const selectorDeps: Record<string, SelectorDeps> = {}
  const events: Record<string, (...args: any[]) => Action> = {}
  let initialState: GriddleState = defaultState

  for (const p of plugins) {
    if (p.initialState) {
      const { settings, ...rest } = p.initialState
      initialState = { ...initialState, ...rest, settings: { ...initialState.settings, ...settings } }
    }
    Object.assign(components, p.components)
    for (const [name, wrap] of Object.entries(p.wrapComponents ?? {})) {
      const base = components[name as ComponentName]
      if (base && wrap) components[name as ComponentName] = wrap(base)
    }
    for (const [k, v] of Object.entries(p.styles ?? {})) if (v) (styleParts[k] ??= []).push(v)
    for (const [type, r] of Object.entries(p.reducers ?? {})) {
      const prev = reducers[type]
      reducers[type] = prev
        ? (state, payload, env) => r(state, payload, { ...env, base: (s, pl) => prev(s, pl ?? payload, env) })
        : r
    }
    for (const [name, s] of Object.entries(p.selectors ?? {})) {
      const prev = selectors[name]
      selectors[name] = prev ? (ctx, sel, _base) => s(ctx, sel, () => prev(ctx, sel, _base)) : s
      const deps = p.selectorDeps?.[name]
      if (deps === "inherit") continue
      if (deps) selectorDeps[name] = deps
      else delete selectorDeps[name]
    }
    Object.assign(events, p.events)
  }

  return {
    plugins,
    initialState,
    components: components as Record<ComponentName, ComponentImpl>,
    styles: Object.fromEntries(Object.entries(styleParts).map(([k, v]) => [k, v.join(" ")])),
    reducers,
    selectors,
    selectorDeps,
    events
  }
}

/** Run a reducer by action type; unknown types are ignored. */
export const reduce = (
  composed: ComposedPlugins,
  state: GriddleState,
  action: Action,
  data: ReadonlyArray<Row>,
  memo?: SelectorMemo
): GriddleState => {
  const r = composed.reducers[action.type]
  if (!r) return state
  return r(state, action.payload, {
    data,
    sel: resolveSelectors(composed, data, state, memo),
    base: (s) => s
  })
}

interface MemoSlot {
  deps: ReadonlyArray<unknown>
  value: unknown
}

/**
 * One slot per selector name, holding the last result and the deps it was computed from.
 * Keep one per grid instance and pass it to `resolveSelectors` and `reduce`.
 *
 * Design reference: the dependency-identity memo used by TanStack Table's row-model stages and
 * TanStack Virtual's `memo`. Reimplemented here, no TanStack code is used. See THIRD_PARTY_NOTICES.md.
 */
export type SelectorMemo = Map<string, MemoSlot>
export const createSelectorMemo = (): SelectorMemo => new Map()

const sameDeps = (a: ReadonlyArray<unknown>, b: ReadonlyArray<unknown>) =>
  a.length === b.length && a.every((x, i) => Object.is(x, b[i]))

const memos = new WeakMap<ComposedPlugins, WeakMap<ReadonlyArray<Row>, SelectorMemo>>()

/** Memo for components that have no instance to hang one on: keyed by plugin set, then by the data array. */
export const memoFor = (composed: ComposedPlugins, data: ReadonlyArray<Row>): SelectorMemo => {
  let byData = memos.get(composed)
  if (!byData) memos.set(composed, (byData = new WeakMap()))
  let memo = byData.get(data)
  if (!memo) byData.set(data, (memo = createSelectorMemo()))
  return memo
}

/**
 * Lazily resolve selectors for one (data, state) pair. Each selector runs at most once per call.
 * With a `memo`, selectors that declare deps are also skipped when their deps are unchanged since
 * the previous call, so a sort change does not refilter and a scroll does not resort.
 */
export const resolveSelectors = (
  composed: ComposedPlugins,
  data: ReadonlyArray<Row>,
  state: GriddleState,
  memo?: SelectorMemo
): Selectors => {
  const ctx = { data, state }
  const cache = new Map<string, unknown>()
  const out: Record<string, unknown> = {}
  const compute = (name: string) => {
    const depsOf = memo ? composed.selectorDeps[name] : undefined
    if (!memo || !depsOf) return composed.selectors[name]!(ctx, out as Selectors, () => undefined)
    const deps = depsOf(ctx, out as Selectors)
    const slot = memo.get(name)
    if (slot && sameDeps(slot.deps, deps)) return slot.value
    const value = composed.selectors[name]!(ctx, out as Selectors, () => undefined)
    memo.set(name, { deps, value })
    return value
  }
  for (const name of Object.keys(composed.selectors)) {
    Object.defineProperty(out, name, {
      enumerable: true,
      get: () => {
        if (!cache.has(name)) cache.set(name, compute(name))
        return cache.get(name)
      }
    })
  }
  return out as Selectors
}

export const resolveView = (composed: ComposedPlugins, data: ReadonlyArray<Row>, state: GriddleState, memo?: SelectorMemo) =>
  resolveSelectors(composed, data, state, memo).view

/** Initial state: composed defaults, then the caller's config, then page clamping happens on read. */
export const initialStateFor = (composed: ComposedPlugins, config: Partial<Omit<GriddleState, "settings">> & { settings?: Record<string, unknown> } = {}): GriddleState => {
  const { settings, ...rest } = config
  const defined = Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== undefined))
  return { ...composed.initialState, ...defined, settings: { ...composed.initialState.settings, ...settings } } as GriddleState
}

/** Effect service holding a composed plugin set, for apps that prefer Layers. */
export class GriddlePlugins extends Context.Service<GriddlePlugins, ComposedPlugins>()("griddle/Plugins") {
  static layer = (plugins: ReadonlyArray<PluginInput> = []) => Layer.succeed(GriddlePlugins, composePlugins(plugins))
}

/**
 * v1's `events` prop. Callbacks run synchronously, right after the reducer produced the new state
 * (so `onSort` sees the sort that is now in effect). They are for side effects such as fetching
 * server data; they cannot change the state.
 */
export interface GriddleEvents {
  readonly onFilter?: (filter: string) => void
  readonly onSort?: (sort: GriddleState["sort"]) => void
  readonly onNext?: (page: number) => void
  readonly onPrevious?: (page: number) => void
  readonly onGetPage?: (page: number) => void
}

export const notifyEvents = (events: GriddleEvents | undefined, action: Action, after: GriddleState): void => {
  if (!events) return
  switch (action.type) {
    case A.SET_FILTER: return events.onFilter?.(after.filter)
    case A.TOGGLE_SORT:
    case A.SET_SORT: return events.onSort?.(after.sort)
    case A.NEXT_PAGE: return events.onNext?.(after.page)
    case A.PREVIOUS_PAGE: return events.onPrevious?.(after.page)
    case A.SET_PAGE: return events.onGetPage?.(after.page)
  }
}
