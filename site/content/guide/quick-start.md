# Quick start

Install Griddle 2 from npm, then drop a grid into an Effect UI view.

## Install

```sh
npm install griddle-effect effect
```

`effect` is a peer dependency (4.2.0 or later in the 4.x line), so your app and Griddle share one copy of Effect.

## Run the docs from the repository

```sh
git clone https://github.com/GriddleGriddle/Griddle
cd Griddle
pnpm install
pnpm site:dev     # this site, with live examples
pnpm test         # unit tests
```

## Use it in a view

```ts
import { Griddle } from "griddle-effect"

// Inside an Effect UI view function `h`:
Griddle(h, {
  props: {
    data: [{ id: 1, name: "Ada", score: 920 }, { id: 2, name: "Grace", score: 850 }],
    config: { pageSize: 10 }
  }
})
```

`data` is an array of plain objects. `config` is optional and sets the initial filter, sort, page size, columns and more. See [props and config](#/api/props).

## Mount it

```ts
import { BrowserHost } from "effect/ui/html"
import { Effect, Layer } from "effect"
import { Griddle } from "griddle-effect"

const Main = BrowserHost.mount(Griddle, { data }, document.getElementById("app")!)
Layer.launch(Main).pipe(Effect.runFork)
```

## Make your own grid

`makeGriddle` builds a component with your plugins, columns and callbacks baked in:

```ts
import { ColumnDefinition, makeGriddle, RowDefinition, VirtualScrollPlugin } from "griddle-effect"

export const Grid = makeGriddle({
  definition: RowDefinition({
    rowKey: "id",
    columns: [ColumnDefinition({ id: "name", title: "Person" }), ColumnDefinition({ id: "score" })]
  }),
  events: { onNext: (page) => console.log("page", page) },
  plugins: [VirtualScrollPlugin({ rowHeight: 28, viewportHeight: 280 })]
})
```

## No UI at all

```ts
import { createGriddle } from "griddle-effect"

const g = createGriddle({ data, pageSize: 20 })
g.handlers.toggleSort("name")
g.getView().rows   // plain data
```
