import type { ComponentName, GriddlePlugin } from "../plugin.ts"

// Default components. Each is `(h, ctx) => builder`. `h` is the Effect UI builder
// from the renderer's view; plugins override any of these by name.

/** Text for a slot: the `text` config (v1 `textProperties`) or the default. */
const t = (ctx: any, key: string, fallback: string): string => ctx.view.text[key] ?? fallback

const Layout = (h: any, ctx: any) =>
  h.div.class(ctx.cls("Layout")).children(
    h.div.class(ctx.cls("Toolbar")).children(
      ctx.components.Filter(h, ctx),
      ctx.view.enableSettings
        ? h.button
          .attr("type", "button")
          .attr("data-action", "toggle-settings")
          .class(ctx.cls("SettingsToggle"))
          .on("click", ctx.msg.toggleSettings!())
          .children(t(ctx, "settingsToggle", "Settings"))
        : null
    ),
    ctx.view.enableSettings && ctx.view.settingsOpen ? ctx.components.Settings(h, ctx) : null,
    ctx.view.loading
      ? ctx.components.Loading(h, ctx)
      : ctx.view.rows.length === 0
      ? ctx.components.NoResults(h, ctx)
      : ctx.components.Table(h, ctx),
    ctx.view.loading ? null : ctx.components.Pagination(h, ctx)
  )

const Table = (h: any, ctx: any) =>
  h.table.class(ctx.cls("Table")).children(
    ctx.components.TableHead(h, ctx),
    ctx.components.TableBody(h, ctx)
  )

const TableHead = (h: any, ctx: any) =>
  h.thead.class(ctx.cls("TableHead")).children(
    h.tr.children(ctx.view.columns.map((column: any) => ctx.components.HeaderCell(h, { ...ctx, column })))
  )

const HeaderCell = (h: any, { cls, column, msg }: any) => {
  const sortable = column.sortable !== false
  const mark = column.sortDirection === "asc" ? " ▲" : column.sortDirection === "desc" ? " ▼" : ""
  const cell = h.th
    .class(cls("HeaderCell"))
    .attr("data-column", column.id)
    .attr("aria-sort", column.sortDirection === "asc" ? "ascending" : column.sortDirection === "desc" ? "descending" : "none")
  return sortable
    ? cell.children(
      h.button.attr("type", "button").class(cls("SortButton")).on("click", msg.toggleSort!(column.id)).children(
        column.title + mark
      )
    )
    : cell.children(column.title)
}

const TableBody = (h: any, ctx: any) =>
  h.tbody.class(ctx.cls("TableBody")).children(ctx.view.rows.map((row: any) => ctx.components.Row(h, { ...ctx, row })))

const Row = (h: any, ctx: any) =>
  h.tr.class(ctx.cls("Row")).attr("data-row", ctx.row.key).children(
    ctx.view.columns.map((column: any) => ctx.components.Cell(h, { ...ctx, column, value: ctx.row.data[column.id] }))
  )

const Cell = (h: any, { cls, value, column }: any) =>
  h.td.class(cls("Cell")).attr("data-column", column.id).children(value === undefined || value === null ? "" : String(value))

const Filter = (h: any, ctx: any) =>
  h.input
    .attr("type", "search")
    .attr("placeholder", t(ctx, "filterPlaceholder", "Filter…"))
    .attr("aria-label", "Filter")
    .class(ctx.cls("Filter"))
    .value(ctx.view.filter)
    .on("input", ({ value }: { value: string }) => ctx.msg.setFilter!(value))

const PageDropdown = (h: any, ctx: any) => {
  const p = ctx.view.pagination
  return h.select
    .attr("aria-label", "Page")
    .class(ctx.cls("PageDropdown"))
    .value(String(p.page))
    .on("change", ({ value }: { value: string }) => ctx.msg.setPage!(Number(value)))
    .children(
      Array.from({ length: p.maxPage }, (_, i) =>
        h.option.attr("value", String(i + 1)).selected(i + 1 === p.page).children(String(i + 1)))
    )
}

const Pagination = (h: any, ctx: any) => {
  const p = ctx.view.pagination
  return h.nav.class(ctx.cls("Pagination")).attr("aria-label", "Pagination").children(
    h.button.attr("type", "button").disabled(!p.hasPrevious).on("click", ctx.msg.previousPage!()).children(t(ctx, "previous", "Previous")),
    h.span.attr("data-role", "page-status").children(
      "Page ",
      ctx.components.PageDropdown(h, ctx),
      ` of ${p.maxPage}`
    ),
    h.button.attr("type", "button").disabled(!p.hasNext).on("click", ctx.msg.nextPage!()).children(t(ctx, "next", "Next"))
  )
}

const Settings = (h: any, ctx: any) =>
  h.fieldset.class(ctx.cls("Settings")).children(
    h.legend.children("Columns"),
    ctx.sel.columnIds.map((id: string) => {
      const visible = ctx.view.columns.some((c: any) => c.id === id)
      return h.label.attr("data-setting", id).children(
        h.input.attr("type", "checkbox").checked(visible).on("change", ctx.msg.toggleColumn!(id)),
        ` ${id}`
      )
    }),
    h.label.attr("data-setting", "pageSize").children(
      "Rows per page ",
      h.input
        .attr("type", "number")
        .attr("min", "1")
        .attr("aria-label", "Rows per page")
        .value(String(ctx.view.pagination.pageSize))
        .on("change", ({ value }: { value: string }) => ctx.msg.setPageSize!(Number(value)))
    )
  )

const NoResults = (h: any, ctx: any) => h.p.class(ctx.cls("NoResults")).children(t(ctx, "noResults", "No results"))

const Loading = (h: any, ctx: any) =>
  h.p.class(ctx.cls("Loading")).attr("role", "status").children(t(ctx, "loading", "Loading..."))

const defaults: Record<ComponentName, (h: any, ctx: any) => any> = {
  Layout, Table, TableHead, HeaderCell, TableBody, Row, Cell, Filter, Pagination, PageDropdown, Settings, NoResults, Loading
}

/** The default look: a plugin like any other, composed first so every plugin can override it. */
export const DefaultComponents: GriddlePlugin = { name: "default-components", components: defaults }
