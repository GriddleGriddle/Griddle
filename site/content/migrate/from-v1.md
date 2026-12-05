# Migrating from v1

v1 is `griddle-react` 1.13.1 (React 16, Redux). The v1 docs stay online: [Griddle v1 docs](https://griddlegriddle.github.io/Griddle/docs/).

> **How close is it?** The most-used v1 APIs are in. The three known differences below are the ones found so far, and not every v1 behavior has been compared against v2.

## Mapping

| v1 | v2 |
| --- | --- |
| `<Griddle data plugins>` | `Griddle(h, { props: { data, config } })` or `makeGriddle({ plugins })` |
| `plugins.LocalPlugin` | `LocalPlugin()`, on by default; `local: false` for server data |
| `plugins.PositionPlugin({ tableHeight, rowHeight })` | `VirtualScrollPlugin({ viewportHeight, rowHeight })` |
| `<RowDefinition>` and `<ColumnDefinition>` children | `RowDefinition({ columns: [ColumnDefinition(...)] })` passed as `definition` |
| `customComponent` | `customComponent(h, props)` rendering the cell contents |
| `sortMethod(data, column, asc)` | `sortMethod(a, b, rowA, rowB)`, an ascending comparator |
| `cssClassName`, `headerCssClassName` | Same names, string or function |
| `rowKey` | `rowKey` on `RowDefinition` or `config.rowKey` |
| `events` prop | `events` option on `makeGriddle` or `createGriddle` |
| `sortProperties`, `pageProperties` | `config.sort`, `config.pageSize`, `config.page` |
| `textProperties` | `config.text` |
| `enableSettings` | `config.enableSettings` |
| `RowEnhancer`, `CellEnhancer` | `wrapComponents` |
| Plugin `reducer`, `selectors`, `components`, `initialState` | `reducers`, `selectors`, `components`, `initialState` (plus `styles`, `wrapComponents`, `events`) |

## Known differences

1. **Sort cycle.** v1 toggles ascending and descending forever. v2 cycles ascending, descending, off.
2. **Empty data.** v1 says "No results found." and hides pagination. v2 says "No results" and still shows pagination.
3. **Late data.** v1 shows an internal `griddleKey` column when data arrives after mount. v2 does not.

## By design

- **No Redux.** `connect`, `storeKey`, `reduxMiddleware` and Immutable state are gone. State is plain, serializable data. Use `subscribe` or the `changes` stream where you used store listeners.
- **No JSX.** Components are `(h, ctx) => builder` functions.
- **Callbacks** run synchronously after the state changes and cannot alter it.

## Not implemented yet

`styleConfig` and icons, `LegacyStylePlugin`, column `width`, row and cell mouse handler props, nested (dotted) column ids, variable row height, per-column filter UI, hidden-columns list, standalone component exports.
