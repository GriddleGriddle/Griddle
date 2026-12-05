# Introduction

Griddle 2 is the customizable datagrid, rebuilt for EffectUI. It keeps plugins, replaceable components and declarative columns, and adds virtual scrolling and a headless core.

> **Alpha.** This is `griddle-effect` 2.0.0-alpha.0. It is not published to npm yet and it is not 1:1 with v1. The [migration page](#/migrate/from-v1) lists exactly what matches and what does not.

## What you get

- **Effect UI component.** `Griddle` renders with the Effect UI HTML builder (`effect/ui/html`, shipped inside `effect` 4.2.0).
- **A headless core.** `createGriddle` gives you rows, columns and pagination as plain data, with no UI and no Effect required. An Effect version, `makeHeadless`, exposes a `Stream` of views.
- **v1-style plugins.** Components, reducers, selectors, initial state and styles compose in order, later plugins win. `LocalPlugin` (client-side sort, filter, page) is on by default.
- **Declarative columns.** `RowDefinition` and `ColumnDefinition` cover titles, order, visibility, custom cells, class names, sort methods and `extraData`.
- **Virtual scrolling.** `VirtualScrollPlugin` windows rows with Effect UI's `VirtualList`, so 100,000 rows stay light in the DOM.
- **Memoized pipeline.** Filter, sort and page stages are reused while their inputs keep the same identity. See [credits](#/credits) for the prior art.

## Using the React version?

The documentation for the React version (`griddle-react` 1.14.0) is still online: [View legacy React docs](https://griddlegriddle.github.io/Griddle/docs/).

## Next

Start with the [quick start](#/guide/quick-start), then open the [examples](#/examples/basic).
