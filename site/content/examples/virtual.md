# Virtual scroll, 100,000 rows

`VirtualScrollPlugin` renders only the rows in view, using Effect UI's `VirtualList` as a `<tbody>`.

## Notes

Scrolling does not go through the grid's own update, and rows render through the same `Row` and `Cell` components as the default grid, so overrides and column definitions still apply. Rows have a fixed height (`rowHeight`). Variable row height is not supported yet.
