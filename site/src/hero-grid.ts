import { ColumnDefinition, makeGriddle, RowDefinition } from "griddle-effect"

const customers = ["Northwind", "Contoso", "Fabrikam", "Acme Corp", "Globex", "Initech", "Umbrella", "Hooli", "Stark Labs", "Wayne Co", "Vandelay", "Soylent"]
const plans = ["Starter", "Team", "Business", "Enterprise"]
const statuses = ["Paid", "Pending", "Paid", "Paid", "Overdue"]

const rows = Array.from({ length: 48 }, (_, i) => ({
  id: 1001 + i,
  customer: customers[(i * 7) % customers.length]!,
  plan: plans[(i * 3 + 1) % plans.length]!,
  amount: 120 + ((i * 7919) % 4880),
  status: statuses[(i * 5) % statuses.length]!
}))

const money = (n: number) => `$${n.toLocaleString("en-US")}`

export const HeroGrid = makeGriddle({
  name: "HeroGrid",
  definition: RowDefinition({
    rowKey: "id",
    columns: [
      ColumnDefinition({ id: "customer", title: "Customer", order: 1 }),
      ColumnDefinition({ id: "plan", title: "Plan", order: 2 }),
      ColumnDefinition({
        id: "amount",
        title: "Amount",
        order: 3,
        customComponent: (h, { value }) => h.span.class("num").children(money(Number(value)))
      }),
      ColumnDefinition({
        id: "status",
        title: "Status",
        order: 4,
        customComponent: (h, { value }) => h.span.class(`pill pill-${String(value).toLowerCase()}`).children(String(value))
      }),
      ColumnDefinition({ id: "id", visible: false })
    ]
  })
})

export const heroProps = { data: rows, config: { pageSize: 6, enableSettings: false, text: { filterPlaceholder: "Filter orders" } } }
