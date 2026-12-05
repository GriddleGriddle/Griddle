# Headless API

The same pipeline without a UI.

## createGriddle

```ts
import { createGriddle } from "griddle-effect"

const g = createGriddle({ data, pageSize: 20, events: { onNext: console.log } })
g.handlers.toggleSort("name")
g.handlers.setPage(2)
const view = g.getView()   // { rows, columns, pagination, window, filter, loading, ... }
const stop = g.subscribe((v) => render(v))
g.setData(newData)         // null means loading
```

It accepts the same options as `makeGriddle` (`plugins`, `local`, `definition`, `events`) plus every `config` field and `data`.

## makeHeadless (Effect)

```ts
import { makeHeadless } from "griddle-effect"

const g = yield* makeHeadless({ data })
yield* g.actions.setPage(2)
const view = yield* g.view
g.changes   // Stream<GriddleView>
```

`GriddleService.layer(options)` provides the handle as a service for Layer-based apps.

## The view

`view.rows` has `{ key, index, data }` for the rows to show. `view.columns` has the visible columns with `title` and `sortDirection`. `view.pagination` has `page`, `pageSize`, `maxPage`, `total`, `hasNext` and `hasPrevious`.
