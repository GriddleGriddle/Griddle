# Griddle v2 · Effect UI

Griddle as an [Effect UI](https://ui.effect.website/) component (`effect` 4.2.0, which ships Effect UI as `effect/ui`, `effect/ui/html` and `effect/ui/kit`), with a headless core and v1-style plugins.

The React version (Griddle v1, `griddle-react`) lives on the `v1` branch. Its docs are archived at https://griddlegriddle.github.io/Griddle/docs/ (older v0: https://griddlegriddle.github.io/v0-docs/). See the migration page on the docs site for what matches v1.

```sh
npm install griddle-effect effect
```

`effect` (4.2.0 or later in the 4.x line) is a peer dependency.

```ts
// Headless, no Effect needed
const g = createGriddle({ data, pageSize: 20, plugins: [VirtualScrollPlugin({ rowHeight: 28, viewportHeight: 280 })] })
g.handlers.toggleSort("name"); g.getView() // { rows, columns, pagination, window, filter, ... } plain data

// Headless, Effect
const g = yield* makeHeadless({ data })      // or GriddleService.layer({ data })
yield* g.actions.setPage(2); const view = yield* g.view; g.changes // Stream<GriddleView>

// Effect UI
const Grid = makeGriddle({ plugins: [LocalPlugin(), MyPlugin] })
Grid(h, { props: { data, config: { pageSize: 10 } } })
```

Plugin shape (all fields optional, composed in order, later wins): `initialState`, `components`, `styles`, `reducers`, `selectors`, `events`. `LocalPlugin` (client-side sort/filter/page) is included by default; pass `local: false` for server-side data.

To work on the repo: `pnpm install && pnpm test && pnpm typecheck`; `pnpm dev` runs the demo (`demo/main.ts`).

## Docs site

`pnpm site:dev` runs the docs site with live examples (port 5392). `pnpm site:build` builds it to `site/dist`, `pnpm site:preview` serves the build, and `pnpm site:check` clicks through every page in headless Chromium and fails on console errors. Source is in `site/`.

## Performance

`pnpm bench` runs a headless benchmark (10k and 100k rows). The pipeline is memoized per stage by dependency identity and the virtual scroll plugin uses Effect UI's `VirtualList`.

## Prior art and credits

The memoization and windowing ideas follow [TanStack Table](https://github.com/TanStack/table) (MIT, Copyright (c) 2016 Tanner Linsley, read at commit `6d48b56`) and [TanStack Virtual](https://github.com/TanStack/virtual) (MIT, Copyright (c) 2021-present Tanner Linsley, read at commit `35112b8`). They were reimplemented here; no TanStack code was copied and there is no TanStack dependency. See [`THIRD_PARTY_NOTICES.md`](https://github.com/GriddleGriddle/Griddle/blob/main/THIRD_PARTY_NOTICES.md).
