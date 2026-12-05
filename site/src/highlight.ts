// A tiny highlighter for the code on this site (ts, js, css, sh, json). Regex only; no dependency.
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

const KEYWORDS = new Set(
  "import export from const let var function return if else for while of in new class extends type interface as typeof readonly async await yield default switch case break continue throw try catch finally null undefined true false void this satisfies"
    .split(" ")
)

const TOKEN = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|(\b\d[\d_.]*\b)|([A-Za-z_$][\w$]*)(\s*\()?/g

export const highlight = (code: string, lang = "ts"): string => {
  if (lang === "sh" || lang === "bash") {
    return esc(code)
      .split("\n")
      .map((l) => (l.trimStart().startsWith("#") ? `<span class="tok-c">${l}</span>` : l.replace(/^(\$ )/, '<span class="tok-c">$1</span>')))
      .join("\n")
  }
  let out = ""
  let last = 0
  for (const m of code.matchAll(TOKEN)) {
    out += esc(code.slice(last, m.index))
    const [all, comment, str, num, word, call] = m
    if (comment) out += `<span class="tok-c">${esc(comment)}</span>`
    else if (str) out += `<span class="tok-s">${esc(str)}</span>`
    else if (num) out += `<span class="tok-n">${esc(num)}</span>`
    else if (word && KEYWORDS.has(word)) out += `<span class="tok-k">${word}</span>${esc(call ?? "")}`
    else if (word && call) out += `<span class="tok-f">${word}</span>${esc(call)}`
    else if (word && /^[A-Z]/.test(word)) out += `<span class="tok-t">${word}</span>`
    else out += esc(all)
    last = (m.index ?? 0) + all.length
  }
  return out + esc(code.slice(last))
}
