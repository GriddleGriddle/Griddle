# Props and config

## Component props

| Prop | Type | Notes |
| --- | --- | --- |
| `data` | `ReadonlyArray<Record<string, unknown>> \| null` | The rows. `null` or missing shows the Loading component. |
| `config` | `GriddleConfig` | Optional initial state. Every field is optional. |

## `config`

| Field | Type | Meaning |
| --- | --- | --- |
| `filter` | `string` | Initial filter text. |
| `sort` | `{ column, direction: "asc" \| "desc" }[]` | Initial sort. |
| `page` | `number` | Initial page, 1-based. Clamped on read. |
| `pageSize` | `number` | Rows per page (default 10). `0` disables paging for virtual grids. |
| `columns` | `ColumnProperties[]` | `id`, `title`, `order`, `visible`, `sortable`, `filterable`. |
| `rowKey` | `string` | Property that identifies a row. Default: `id`, then `griddleKey`, then the index. |
| `enableSettings` | `boolean` | Show the settings toggle and panel (default `true`). |
| `text` | `Record<string, string>` | Text overrides: `settingsToggle`, `filterPlaceholder`, `next`, `previous`, `noResults`, `loading`. |
| `rowHeight`, `viewportHeight`, `overscan` | `number` | Windowing inputs for the headless `window` selector. |
| `settings` | `Record<string, unknown>` | Plugin-owned state. |

## `makeGriddle(options)`

| Option | Meaning |
| --- | --- |
| `plugins` | Plugins (or functions returning one), composed in order, later wins. |
| `local` | `false` for server-side data: skips `LocalPlugin`, so `data` is the finished page. |
| `definition` | A `RowDefinition`. See [definitions](#/api/definitions). |
| `events` | `onFilter`, `onSort`, `onNext`, `onPrevious`, `onGetPage`. |
| `name` | Component name, useful when you mount several grids. |

## Components

Plugins can replace any of these by name: `Layout`, `Table`, `TableHead`, `HeaderCell`, `TableBody`, `Row`, `Cell`, `Filter`, `Pagination`, `PageDropdown`, `Settings`, `NoResults`, `Loading`. Each is `(h, ctx) => builder`. `ctx` has `view`, `sel`, `msg`, `cls` and `components`, plus `row`, `column` and `value` where they apply.

Every component carries a stable `griddle-<Name>` class (`griddle-Row`, `griddle-Cell`, and so on) for styling. This site's theme is in `site/src/styles/grid.css`.
