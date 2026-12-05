# Plugins

```ts
import type { GriddlePlugin } from "griddle-effect"

const MyPlugin: GriddlePlugin = {
  name: "my-plugin",
  initialState: { pageSize: 25 },
  styles: { Row: "my-row" },
  components: { NoResults: (h) => h.p.children("Nothing here") },
  wrapComponents: { Cell: (base) => (h, ctx) => base(h, ctx) },
  reducers: { MY_ACTION: (state, payload, env) => state },
  selectors: { total: (ctx, sel, base) => base() },
  events: { myAction: () => ({ type: "MY_ACTION" }) }
}
```

Plugins compose in order after the core plugin. Later components, reducers and selectors win, styles are joined, settings are merged one level, and events are unioned.

## Fields

| Field | Meaning |
| --- | --- |
| `initialState` | Merged over the default state. |
| `components` | Replace components by name. |
| `wrapComponents` | `(base) => impl` per component. Receives the component built so far. |
| `styles` | Extra class names per component. |
| `reducers` | By action type. `env.base` reaches the earlier reducer, `env.sel` the selectors for the incoming state. |
| `selectors` | `(ctx, sel, base) => value`. `sel` is the final composed set, `base()` the previous layer. |
| `selectorDeps` | Dependencies for memoization. See below. |
| `events` | Action creators. They appear in `ctx.msg` (UI) and `handlers` or `actions` (headless). |

## Selectors

`data`, `loading`, `columnIds`, `columns`, `filteredData`, `sortedData`, `total`, `maxPage`, `pageData`, `window`, `visibleRows`, `pagination`, `rowKeyOf`, `sortMethods`, `view`.

## Memoization

A selector that declares `selectorDeps` is computed again only when one of its dependencies changes identity. A selector override without deps always recomputes, so memoization is off for it. `"inherit"` keeps the previous layer's deps, for a wrapper whose result depends only on `base()`.

## Built-in plugins

- `LocalPlugin()` client-side sort, filter and page. On by default.
- `VirtualScrollPlugin({ rowHeight, viewportHeight, overscan })` windows rows with `VirtualList`.
- `DefinitionPlugin(definition)` what `definition` uses internally.

## Core actions

`setFilter`, `setPage`, `nextPage`, `previousPage`, `setPageSize`, `toggleSort`, `setSort`, `scrolled`, `setViewport`, `toggleColumn`, `toggleSettings`, `setSetting`.
