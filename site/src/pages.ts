export const ARCHIVE_URL = "https://griddlegriddle.github.io/Griddle/docs/"

export interface ExampleModule {
  Grid: unknown
  props: unknown
}
export interface Page {
  readonly path: string
  readonly section: "Guide" | "Examples" | "Reference" | "Migrate" | "About"
  readonly label: string
  readonly md: string
  readonly example?: { readonly mod: ExampleModule; readonly source: string; readonly file: string; readonly log: boolean }
}

const md = import.meta.glob("../content/**/*.md", { query: "?raw", import: "default", eager: true }) as Record<string, string>
const mods = import.meta.glob("./examples/*.ts", { eager: true }) as Record<string, ExampleModule>
const sources = import.meta.glob("./examples/*.ts", { query: "?raw", import: "default", eager: true }) as Record<string, string>

const content = (name: string) => {
  const text = md[`../content/${name}.md`]
  if (text === undefined) throw new Error(`missing content/${name}.md`)
  return text
}
const example = (slug: string, label: string): Page => ({
  path: `examples/${slug}`,
  section: "Examples",
  label,
  md: content(`examples/${slug}`),
  example: {
    mod: mods[`./examples/${slug}.ts`]!,
    source: sources[`./examples/${slug}.ts`]!,
    file: `examples/${slug}.ts`,
    log: slug === "events"
  }
})

export const pages: ReadonlyArray<Page> = [
  { path: "guide/introduction", section: "Guide", label: "Introduction", md: content("guide/introduction") },
  { path: "guide/quick-start", section: "Guide", label: "Quick start", md: content("guide/quick-start") },
  example("basic", "Basic grid"),
  example("sorting", "Sorting, filtering, paging"),
  example("custom-columns", "Custom columns"),
  example("plugins", "Plugins"),
  example("virtual", "Virtual scroll, 100k rows"),
  example("events", "Events"),
  example("loading", "Loading state"),
  { path: "api/props", section: "Reference", label: "Props and config", md: content("api/props") },
  { path: "api/definitions", section: "Reference", label: "Row and column definitions", md: content("api/definitions") },
  { path: "api/plugins", section: "Reference", label: "Plugins", md: content("api/plugins") },
  { path: "api/headless", section: "Reference", label: "Headless API", md: content("api/headless") },
  { path: "migrate/from-v1", section: "Migrate", label: "Migrating from v1", md: content("migrate/from-v1") },
  { path: "credits", section: "About", label: "Credits and archive", md: content("credits") }
]

export const sections = ["Guide", "Examples", "Reference", "Migrate", "About"] as const
