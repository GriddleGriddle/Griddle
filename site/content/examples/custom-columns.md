# Custom columns

`RowDefinition` and `ColumnDefinition` replace v1's JSX children with plain objects. Each column can set a title, order, visibility, a cell renderer, class names, a sort method and `extraData`.

## Notes

- `customComponent(h, { value, rowData, index, column, extraData })` renders the **contents** of the `<td>`. Return a string, a builder, or an array.
- `sortMethod(a, b, rowA, rowB)` is an ascending comparator. This differs from v1, where `sortMethod` received the whole array.
- `cssClassName` and `headerCssClassName` take a string or a function.
- `rowKey` names the property that identifies a row. A row without it throws a clear error.
