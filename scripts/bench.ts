// Headless benchmark of the Griddle pipeline (no DOM, no Effect UI). Run: pnpm bench
// Each operation is a dispatch followed by getView(), the same work one UI update does.
// Stage counters wrap the selectors through a plugin, so they count real stage evaluations.
import { createGriddle } from "../src/index.ts"
import type { GriddlePlugin } from "../src/index.ts"

type Row = Record<string, unknown>
const teams = ["red", "blue", "green", "gold"]
const makeRows = (n: number): Row[] =>
  Array.from({ length: n }, (_, i) => ({
    id: i + 1,
    name: `user-${String(i + 1).padStart(6, "0")}`,
    team: teams[i % teams.length]!,
    score: (i * 7919) % 100_000
  }))

const stages = ["filteredData", "sortedData", "pageData", "visibleRows"] as const
const counts: Record<string, number> = Object.fromEntries(stages.map((s) => [s, 0]))
const counter: GriddlePlugin = {
  name: "bench-counter",
  selectorDeps: Object.fromEntries(stages.map((s) => [s, "inherit" as const])),
  selectors: Object.fromEntries(
    stages.map((s) => [s, (_c: unknown, _s: unknown, base: () => unknown) => { counts[s]!++; return base() }])
  )
}

const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!
const fmt = (n: number) => n.toFixed(n < 10 ? 2 : 1)

interface Result { rows: number; op: string; ms: number; counts: string }
const results: Result[] = []

const run = (rows: number, op: string, iterations: number, make: () => ReturnType<typeof createGriddle>, step: (g: ReturnType<typeof createGriddle>, i: number) => void) => {
  const g = make()
  g.getView()
  for (let w = 0; w < 2; w++) { step(g, w); g.getView() }
  const times: number[] = []
  for (const s of stages) counts[s] = 0
  for (let i = 0; i < iterations; i++) {
    const t0 = performance.now()
    step(g, i + 2)
    g.getView()
    times.push(performance.now() - t0)
  }
  const per = stages.map((s) => `${s.replace("Data", "").replace("visibleRows", "window")}=${(counts[s]! / iterations).toFixed(1)}`).join(" ")
  results.push({ rows, op, ms: median(times), counts: per })
}

const prefixes = ["user-0", "user-00", "user-000", "user-0000", "user-00000"]
for (const n of [10_000, 100_000]) {
  const data = makeRows(n)
  const base = { data, pageSize: 20, plugins: [counter] }
  const it = n >= 100_000 ? 7 : 15
  run(n, "filter keystroke", it, () => createGriddle({ ...base }), (g, i) => g.handlers.setFilter!(prefixes[i % prefixes.length]!))
  run(n, "sort click (3-state cycle)", it, () => createGriddle({ ...base }), (g) => g.handlers.toggleSort!("score"))
  run(n, "next page (sorted + filtered)", it, () => createGriddle({ ...base, filter: "user-0", sort: [{ column: "score", direction: "asc" }] }), (g, i) => (i % 2 ? g.handlers.previousPage!() : g.handlers.nextPage!()))
  run(n, "scroll tick (virtual)", it * 2, () => createGriddle({ ...base, pageSize: 0, rowHeight: 28, viewportHeight: 280, sort: [{ column: "score", direction: "asc" }] }), (g, i) => g.handlers.scrolled!(i * 140))
}

const w = Math.max(...results.map((r) => r.op.length))
console.log(`node ${process.version}, ${new Date().toISOString().slice(0, 10)}`)
console.log(`${"rows".padEnd(8)}${"operation".padEnd(w + 2)}${"median ms".padEnd(11)}stage evaluations per op`)
for (const r of results) console.log(`${String(r.rows).padEnd(8)}${r.op.padEnd(w + 2)}${fmt(r.ms).padEnd(11)}${r.counts}`)
if (process.argv.includes("--json")) console.log(JSON.stringify(results))
