# Plugins

A plugin is a plain object. Every field is optional: `initialState`, `components`, `wrapComponents`, `styles`, `reducers`, `selectors`, `selectorDeps`, `events`.

## Notes

Click a row to select it. The plugin adds an action, a reducer, and wraps the `Row` component. `wrapComponents` receives the component built so far and returns a replacement, which is the v2 way to do what v1's `RowEnhancer` and `CellEnhancer` did. See the [plugin reference](#/api/plugins).
