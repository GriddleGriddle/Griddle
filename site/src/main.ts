import "./fonts.ts"
import "./styles/tokens.css"
import "./styles/global.css"
import "./styles/docs.css"
import "./styles/grid.css"
import { marked } from "marked"
import { highlight } from "./highlight.ts"
import { setLogSink } from "./live-log.ts"
import { mountComponent } from "./mount.ts"
import { ARCHIVE_URL, pages, sections } from "./pages.ts"
import type { Page } from "./pages.ts"
import { mountBackground } from "./background.ts"
import { logo, logoDefs } from "./logo.ts"
import { HeroGrid, heroProps } from "./hero-grid.ts"

marked.use({
  renderer: {
    code({ text, lang }) {
      return `<pre><code class="lang-${lang ?? "ts"}">${highlight(text, lang ?? "ts")}</code></pre>`
    },
    link({ href, title, tokens }) {
      const external = /^https?:/.test(href)
      const text = this.parser.parseInline(tokens)
      return `<a href="${href}"${title ? ` title="${title}"` : ""}${external ? ' target="_blank" rel="noopener"' : ""}>${text}</a>`
    }
  }
})
const renderMd = (text: string) => marked.parse(text, { async: false }) as string

const ARROW = "&#8599;"
const app = document.getElementById("app")!
document.body.insertAdjacentHTML("afterbegin", logoDefs())
let unmount: Array<() => void> = []

const nav = (current: string) => `
  <header class="nav">
    <a class="brand" href="#/">
      ${logo("brand__mark")}<span class="visually-hidden">Griddle</span>
      <span class="brand__tag">2 alpha</span>
    </a>
    <nav class="nav__links" aria-label="Main">
      <a href="#/guide/introduction"${current.startsWith("guide") ? ' aria-current="page"' : ""}>Guide</a>
      <a href="#/examples/basic"${current.startsWith("examples") ? ' aria-current="page"' : ""}>Examples</a>
      <a href="#/api/props"${current.startsWith("api") ? ' aria-current="page"' : ""}>API</a>
      <a href="#/migrate/from-v1"${current.startsWith("migrate") ? ' aria-current="page"' : ""}>Migrate</a>
      <a class="nav__archive" data-archive-link href="${ARCHIVE_URL}" target="_blank" rel="noopener"><span class="long">View legacy React docs</span><span class="short">Legacy docs</span> ${ARROW}</a>
      <a class="nav__stars" href="https://github.com/GriddleGriddle/Griddle" target="_blank" rel="noopener" aria-label="Griddle on GitHub">
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>
        <span data-star-count>Star</span>
      </a>
    </nav>
  </header>`

const formatStars = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k` : String(n))
const REPO_API = "https://api.github.com/repos/GriddleGriddle/Griddle"
let starLabel = "Star"
let starLoad: Promise<void> | null = null
const loadStars = () => {
  if (!starLoad) {
    starLoad = fetch(REPO_API)
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status))
        return r.json() as Promise<{ stargazers_count?: number }>
      })
      .then((data) => {
        if (typeof data.stargazers_count === "number") starLabel = formatStars(data.stargazers_count)
      })
      .catch(() => undefined)
  }
  return starLoad
}
const paintStars = () => {
  app.querySelectorAll("[data-star-count]").forEach((el) => {
    el.textContent = starLabel
  })
  const link = app.querySelector(".nav__stars")
  if (link) {
    link.setAttribute("aria-label", starLabel === "Star" ? "Star Griddle on GitHub" : `Griddle on GitHub, ${starLabel} stars`)
  }
}
const activateStars = () => {
  paintStars()
  void loadStars().then(paintStars)
}

const footer = () => `
  <footer class="footer">
    <p class="footer__copy">Griddle is MIT licensed. TanStack Table and Virtual are credited as prior art.</p>
    <div class="footer__links">
      <a href="#/guide/quick-start">Quick start</a>
      <a href="#/credits">Credits</a>
      <a data-archive-link href="${ARCHIVE_URL}" target="_blank" rel="noopener">Legacy React docs ${ARROW}</a>
      <a href="https://github.com/GriddleGriddle/Griddle" target="_blank" rel="noopener">GitHub ${ARROW}</a>
    </div>
  </footer>`

const sidebar = (current: string) =>
  `<aside class="sidebar" aria-label="Documentation">` +
  sections
    .map((s) => {
      const items = pages.filter((p) => p.section === s)
      return `<h4>${s}</h4>` + items.map((p) => `<a href="#/${p.path}"${p.path === current ? ' aria-current="page"' : ""}>${p.label}</a>`).join("")
    })
    .join("") +
  `<h4>Legacy</h4><a data-archive-link href="${ARCHIVE_URL}" target="_blank" rel="noopener">Legacy React docs ${ARROW}</a></aside>`

const demoBlock = (page: Page) => {
  const ex = page.example!
  return `
    <div class="demo" data-demo>
      <div class="demo__bar"><span class="demo__dot"></span>Live example, running the real component</div>
      <div class="demo__stage" data-stage></div>
      ${ex.log ? '<pre class="demo__log" data-log aria-live="polite"></pre>' : ""}
    </div>
    <div class="source">
      <div class="source__bar"><span>${ex.file}</span><button type="button" data-copy>Copy</button></div>
      <pre><code>${highlight(ex.source.trim(), "ts")}</code></pre>
    </div>`
}

const activateDemo = (page: Page) => {
  const ex = page.example
  if (!ex) return
  const stage = app.querySelector<HTMLElement>("[data-stage]")!
  const logEl = app.querySelector<HTMLElement>("[data-log]")
  if (logEl) setLogSink((line) => { logEl.textContent += `${line}\n`; logEl.scrollTop = logEl.scrollHeight })
  unmount.push(mountComponent(ex.mod.Grid, ex.mod.props, stage))
  unmount.push(() => setLogSink(null))
  app.querySelector<HTMLButtonElement>("[data-copy]")?.addEventListener("click", (e) => {
    void navigator.clipboard?.writeText(ex.source).catch(() => undefined)
    ;(e.currentTarget as HTMLElement).textContent = "Copied"
  })
}

const docPage = (page: Page) => {
  const html = renderMd(page.md)
  let body = html
  if (page.example) {
    const at = html.indexOf("<h2")
    body = at === -1 ? html + demoBlock(page) : html.slice(0, at) + demoBlock(page) + html.slice(at)
  }
  app.innerHTML = `${nav(page.path)}<div class="docs">${sidebar(page.path)}<main class="content"><article class="prose">${body}</article></main></div>${footer()}`
  document.title = `${page.label} | Griddle 2 on Effect UI`
  activateDemo(page)
}

const LEGACY = "View legacy React docs"
const DESKTOP = "(min-width: 1024px)"

const features: ReadonlyArray<readonly [string, string]> = [
  ["Sort, filter and page", "Click a header to sort, type to filter, move between pages. All of it works out of the box and starts from your config."],
  ["100,000 rows", "Virtual scrolling keeps only the visible rows in the page, so a large table stays responsive."],
  ["Your columns, your cells", "Set titles, order and visibility, render any cell, add class names and custom sort methods."],
  ["Plugins", "Replace or wrap any part of the grid, add actions, and keep your own state alongside the grid's."],
  ["Events", "Run code when the user filters, sorts or changes page, for example to load data from a server."],
  ["Use it without a UI", "The same sorting, filtering and paging as plain data, for tests, server code or another renderer."]
]

const home = () => {
  const examples = pages.filter((p) => p.section === "Examples")
  app.innerHTML = `${nav("")}
  <main>
    <div class="bg" data-bg aria-hidden="true"></div>
    <section class="hero">
      <div class="hero__copy">
        <h1 class="hero__headline">Griddle v2, rebuilt for a modern age<span class="hero__stop">.</span></h1>
        <p class="hero__dek">A datagrid built on EffectUI, for apps written with Effect.</p>
        <p class="hero__sub">Sorting, filtering, paging and virtual scrolling, with custom columns, cells and plugins. Every example in these docs runs the real component.</p>
        <div class="hero__ctas">
          <a class="btn btn-primary" href="#/guide/quick-start">Quick start</a>
          <a class="btn btn-ghost" href="#/examples/basic">See examples</a>
          <a class="btn btn-legacy" data-archive-link href="${ARCHIVE_URL}" target="_blank" rel="noopener">${LEGACY} ${ARROW}</a>
        </div>
      </div>
      <div class="hero__grid" data-hero-grid>
        <div class="frame"><div class="frame__stage" data-stage></div></div>
        <p class="hero__caption">Live. Click a header to sort, or type in the filter.</p>
      </div>
    </section>
    <section class="section">
      <h2>What you get</h2>
      <dl class="features">${features.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join("")}</dl>
    </section>
    <section class="section">
      <h2>Examples</h2>
      <p class="section__lede">Each one runs the real component and shows the code behind it.</p>
      <ul class="example-links">${examples.map((p) => `<li><a href="#/${p.path}"><span>${p.label}</span><span aria-hidden="true">&#8594;</span></a></li>`).join("")}</ul>
    </section>
    <section class="section">
      <div class="legacy">
        <div><h2>Using the React version of Griddle?</h2><p>Its documentation is still online.</p></div>
        <a class="btn btn-legacy" data-archive-link href="${ARCHIVE_URL}" target="_blank" rel="noopener">${LEGACY} ${ARROW}</a>
      </div>
    </section>
  </main>${footer()}`
  document.title = "Griddle v2, rebuilt for a modern age"
  unmount.push(mountBackground(app.querySelector<HTMLElement>("[data-bg]")!))
  const mq = matchMedia(DESKTOP)
  const stage = app.querySelector<HTMLElement>("[data-hero-grid] [data-stage]")!
  let off: (() => void) | null = null
  const sync = () => {
    if (mq.matches && !off) off = mountComponent(HeroGrid, heroProps, stage)
    else if (!mq.matches && off) { off(); off = null }
  }
  mq.addEventListener("change", sync)
  sync()
  unmount.push(() => { mq.removeEventListener("change", sync); off?.() })
}

const route = () => {
  unmount.forEach((f) => f())
  unmount = []
  const path = location.hash.replace(/^#\/?/, "")
  const page = pages.find((p) => p.path === path)
  if (path === "" ) home()
  else if (page) docPage(page)
  else {
    app.innerHTML = `${nav("")}<main class="section"><h2>Page not found</h2><p class="section__lede"><a class="inline-link" href="#/">Back to the start</a></p></main>${footer()}`
  }
  activateStars()
  window.scrollTo(0, 0)
}
window.addEventListener("hashchange", route)
route()
