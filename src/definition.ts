import type { Row } from "./core/math.ts"
import type { ColumnProperties } from "./core/state.ts"
import type { CompareFn, ComponentImpl, GriddlePlugin } from "./plugin.ts"

/** What a cell renderer receives (v1 `customComponent` props, minus Redux). */
export interface CellProps {
  readonly value: unknown
  readonly rowData: Row
  /** Index in the original data. */
  readonly index: number
  readonly column: { readonly id: string; readonly title: string; readonly extraData: unknown }
  readonly extraData: unknown
}

/** Renders the contents of a `<td>`. Return a string, a builder, or an array of them. */
export type CellRenderer = (h: any, props: CellProps) => unknown
/** Renders the contents of a `<th>`. */
export type HeadingRenderer = (h: any, props: { readonly column: CellProps["column"]; readonly extraData: unknown }) => unknown

type ClassName<P> = string | ((props: P) => string | undefined)

/** v1's `<ColumnDefinition />`, as a plain object. Pass a list of them in `RowDefinition({ columns })`. */
export interface ColumnDefinitionInput extends ColumnProperties {
  /** Class added to every cell in this column. A function receives the cell's props. */
  readonly cssClassName?: ClassName<CellProps>
  /** Class added to the column heading. */
  readonly headerCssClassName?: ClassName<{ readonly column: CellProps["column"] }>
  /** Replaces the cell contents. */
  readonly customComponent?: CellRenderer
  /** Replaces the heading contents (instead of the sort button; wire sorting yourself if you want it). */
  readonly customHeadingComponent?: HeadingRenderer
  /** Ascending comparator for this column. Used by LocalPlugin when sorting by it. */
  readonly sortMethod?: CompareFn
  /** Anything you want handed back to `customComponent` and class functions. */
  readonly extraData?: unknown
}

/** v1's `<RowDefinition />`. */
export interface RowDefinitionInput {
  /** Property that uniquely identifies a row. Throws on rows that lack it. */
  readonly rowKey?: string
  /** Class added to every row. A function receives the row data and index. */
  readonly cssClassName?: string | ((props: { readonly rowData: Row; readonly index: number }) => string | undefined)
  readonly columns?: ReadonlyArray<ColumnDefinitionInput>
}

export const ColumnDefinition = (definition: ColumnDefinitionInput): ColumnDefinitionInput => definition
export const RowDefinition = (definition: RowDefinitionInput): RowDefinitionInput => definition

const resolveClass = <P>(c: ClassName<P> | undefined, props: P): string | undefined =>
  typeof c === "function" ? c(props) : c

/**
 * Port of v1's RowDefinition/ColumnDefinition. The serializable parts (id, title, order, visible,
 * sortable, filterable) become initial `columns` state; the functions stay in this plugin.
 */
export const DefinitionPlugin = (definition: RowDefinitionInput): GriddlePlugin => {
  const defs = definition.columns ?? []
  const byId = new Map(defs.map((d) => [d.id, d]))
  const sortMethods = Object.fromEntries(defs.filter((d) => d.sortMethod).map((d) => [d.id, d.sortMethod!]))
  const columns: ColumnProperties[] = defs.map(({ id, title, order, visible, sortable, filterable }) => {
    const c: Record<string, unknown> = { id }
    if (title !== undefined) c["title"] = title
    if (order !== undefined) c["order"] = order
    if (visible !== undefined) c["visible"] = visible
    if (sortable !== undefined) c["sortable"] = sortable
    if (filterable !== undefined) c["filterable"] = filterable
    return c as unknown as ColumnProperties
  })
  const withClass = (ctx: any, only: string, extra: string | undefined) =>
    extra
      ? { ...ctx, cls: (name: string, ...rest: Array<string | undefined>) => ctx.cls(name, ...rest, name === only ? extra : undefined) }
      : ctx

  return {
    name: "definition",
    initialState: {
      ...(columns.length > 0 ? { columns } : {}),
      ...(definition.rowKey ? { rowKey: definition.rowKey } : {})
    },
    selectors: { sortMethods: () => sortMethods },
    selectorDeps: { sortMethods: () => [] },
    wrapComponents: {
      Row: (base: ComponentImpl): ComponentImpl => (h, ctx) =>
        base(h, withClass(ctx, "Row", resolveClass(definition.cssClassName, { rowData: ctx["row"].data, index: ctx["row"].index }))),
      Cell: (base: ComponentImpl): ComponentImpl => (h, ctx) => {
        const def = byId.get(ctx["column"].id)
        if (!def) return base(h, ctx)
        const column = { id: ctx["column"].id, title: ctx["column"].title, extraData: def.extraData }
        const props: CellProps = { value: ctx["value"], rowData: ctx["row"].data, index: ctx["row"].index, column, extraData: def.extraData }
        const inner = withClass({ ...ctx, column: { ...ctx["column"], extraData: def.extraData } }, "Cell", resolveClass(def.cssClassName, props))
        if (!def.customComponent) return base(h, inner)
        return h.td.class(inner.cls("Cell")).attr("data-column", column.id).children(def.customComponent(h, props))
      },
      HeaderCell: (base: ComponentImpl): ComponentImpl => (h, ctx) => {
        const def = byId.get(ctx["column"].id)
        if (!def) return base(h, ctx)
        const column = { id: ctx["column"].id, title: ctx["column"].title, extraData: def.extraData }
        const inner = withClass({ ...ctx, column: { ...ctx["column"], extraData: def.extraData } }, "HeaderCell", resolveClass(def.headerCssClassName, { column }))
        if (!def.customHeadingComponent) return base(h, inner)
        return h.th.class(inner.cls("HeaderCell")).attr("data-column", column.id).children(def.customHeadingComponent(h, { column, extraData: def.extraData }))
      }
    }
  }
}
