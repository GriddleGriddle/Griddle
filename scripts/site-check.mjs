// Clicks through every page of the docs site in headless Chromium and fails on console or page errors.
// Needs the site served (pnpm site:preview). Usage: node scripts/site-check.mjs [--shots dir]
import { chromium } from "playwright-core"
import { mkdirSync } from "node:fs"

const base = process.env.SITE_URL ?? "http://127.0.0.1:5392"
const shotsAt = process.argv.includes("--shots") ? process.argv[process.argv.indexOf("--shots") + 1] : null
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? "/usr/bin/chromium", args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-unsafe-swiftshader"] })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const problems = []
page.on("console", (m) => { if ((m.type() === "error" || m.type() === "warning") && !m.text().includes("GL Driver Message")) problems.push(`console ${m.type()}: ${m.text()}`) })
page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`))
page.on("requestfailed", (r) => problems.push(`request failed: ${r.url()}`))
if (shotsAt) mkdirSync(shotsAt, { recursive: true })

await page.goto(base + "/")
await page.waitForSelector("[data-hero-grid] table")
const paths = ["guide/introduction", "guide/quick-start", "examples/basic", "examples/sorting", "examples/custom-columns", "examples/plugins", "examples/virtual", "examples/events", "examples/loading", "api/props", "api/definitions", "api/plugins", "api/headless", "migrate/from-v1", "credits"]
const results = []
const ok = (name, pass, detail = "") => { results.push({ name, pass, detail }); console.log(`${pass ? "PASS" : "FAIL"} ${name}${detail ? "  " + detail : ""}`) }

ok("home renders a live grid in the hero (desktop)", (await page.$$("[data-hero-grid] tbody tr")).length > 0)
ok("hero subhead says built on EffectUI", (await page.textContent(".hero__dek")).includes("built on EffectUI"))
ok("hero headline", (await page.textContent(".hero__headline")).startsWith("Griddle v2, rebuilt for a modern age"))
const legacy = await page.$$eval(".hero__ctas [data-archive-link]", (a) => a.map((x) => [x.textContent.trim(), x.href]))
ok("hero has the View legacy React docs button", legacy.length === 1 && legacy[0][0].startsWith("View legacy React docs") && legacy[0][1] === "https://griddlegriddle.github.io/Griddle/docs/")
await page.waitForSelector(".bg-canvas.is-on", { timeout: 8000 }).catch(() => {})
ok("background canvas is on (WebGL)", (await page.$$(".bg-canvas.is-on")).length === 1)
await page.fill("[data-hero-grid] input[type=search]", "northwind")
await page.waitForTimeout(150)
ok("hero grid filters", (await page.$$eval("[data-hero-grid] tbody tr", (r) => r.every((x) => x.textContent.includes("Northwind")))))
await page.click("[data-hero-grid] th button")
ok("home has archive links in nav and footer", (await page.$$eval("[data-archive-link]", (a) => a.map((x) => x.href))).filter((h) => h === "https://griddlegriddle.github.io/Griddle/docs/").length >= 3)
if (shotsAt) await page.screenshot({ path: `${shotsAt}/griddle-home.png` })

for (const p of paths) {
  await page.goto(`${base}/#/${p}`)
  await page.waitForTimeout(250)
  const h1 = await page.textContent("article h1").catch(() => null)
  ok(`page ${p}`, !!h1, h1 ?? "no h1")
  if (p === "examples/loading") ok("  examples/loading starts in the Loading state", (await page.$$(".griddle-Loading")).length === 1)
  else if (p.startsWith("examples/")) {
    const rows = await page.$$eval("[data-stage] tbody tr", (r) => r.length)
    ok(`  ${p} grid mounted`, rows > 0, `${rows} rows in DOM`)
  }
}

// interactions
await page.goto(`${base}/#/examples/events`)
await page.waitForSelector("[data-stage] table")
await page.click("[data-stage] button:text-is('Next')")
await page.selectOption("[data-stage] select[aria-label=Page]", "4")
await page.click("[data-stage] th button")
await page.fill("[data-stage] input[type=search]", "ada")
await page.waitForTimeout(200)
const log = await page.textContent("[data-log]")
ok("events example logs callbacks", ["onNext", "onGetPage(4)", "onSort", 'onFilter("ada")'].every((s) => log.includes(s)), log.replace(/\n/g, " | "))

await page.goto(`${base}/#/examples/loading`)
await page.waitForSelector("[data-stage] .griddle-Loading")
await page.click("[data-stage] button:text-is('Load data')")
await page.waitForSelector("[data-stage] tbody tr")
ok("loading example: Loading then rows", true)

await page.goto(`${base}/#/examples/virtual`)
await page.waitForSelector("[data-stage] tbody tr")
const n = await page.$$eval("[data-stage] tbody tr", (r) => r.length)
ok("virtual example renders a window of 100k rows", n > 3 && n < 80, `${n} rows in DOM`)

await page.goto(`${base}/#/examples/plugins`)
await page.waitForSelector("[data-stage] tbody tr")
await page.click("[data-stage] tbody tr")
await page.waitForTimeout(150)
ok("plugins example: click selects a row", (await page.$$("[data-stage] .is-selected")).length === 1)
if (shotsAt) await page.screenshot({ path: `${shotsAt}/griddle-example-custom-columns.png` })

await page.goto(`${base}/#/examples/custom-columns`)
await page.waitForSelector("[data-stage] tbody tr")
await page.waitForTimeout(300)
ok("custom columns: custom cells, hidden id", (await page.$$("[data-stage] .score__bar")).length > 0 && (await page.$$("[data-stage] th[data-column=id]")).length === 0)
if (shotsAt) await page.screenshot({ path: `${shotsAt}/griddle-example-custom-columns.png` })

const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } })
await mobile.goto(base + "/")
await mobile.waitForSelector(".hero__headline")
await mobile.waitForTimeout(500)
ok("mobile: hero grid is not mounted", (await mobile.$$("[data-hero-grid] table")).length === 0 && !(await mobile.isVisible("[data-hero-grid]")))
ok("mobile: legacy docs button visible", await mobile.isVisible(".hero__ctas .btn-legacy"))
ok("mobile: no horizontal scroll", await mobile.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
await mobile.close()
ok("no console or page errors", problems.length === 0, problems.join(" ; "))
await browser.close()
process.exit(results.some((r) => !r.pass) ? 1 : 0)
