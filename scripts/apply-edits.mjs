#!/usr/bin/env node
/**
 * Puts the words from content/ into the built pages.
 *
 *   node scripts/apply-edits.mjs [folder]      (default: out)
 *
 * The pages in public/ are a copy of the old WordPress site, so their words sit
 * inside a lot of code. The parts that change often live in content/ as plain
 * text, and the pages mark where each one goes:
 *
 *   <!-- edit:hours --> ... <!-- /edit:hours -->
 *
 * Runs on every build and needs nothing installed.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const BLUE = 'color: #243166;'
const TEAL = 'color: #2eb2a5;'

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }
const escape = (s) => s.replace(/[&<>"]/g, (c) => ENTITIES[c])

/** Plain words, with [words](address) as a link and **words** in bold. */
export function words(text) {
  let out = ''
  let last = 0
  for (const m of text.matchAll(/\[([^\]]+)\]\(([^()\s]+)\)|\*\*([^\s*](?:[^*]*[^\s*])?)\*\*/g)) {
    out += escape(text.slice(last, m.index))
    last = m.index + m[0].length
    if (m[3]) {
      out += `<strong>${escape(m[3])}</strong>`
      continue
    }
    const safe = /^(https?:|mailto:|tel:|\.{0,2}\/|#)/i.test(m[2]) ? m[2] : '#'
    const away = /^https?:/i.test(safe) ? ' target="_blank" rel="noopener"' : ''
    out += `<a style="${TEAL}" href="${escape(safe)}"${away}>${escape(m[1])}</a>`
  }
  return out + escape(text.slice(last))
}

const row = (first, rest) => {
  const width = rest.length === 1 ? '50%' : '33.3333%'
  const cols = rest
    .map((c) => `<div class="sbs-col" style="width:${width}">${words(c)}</div> `)
    .join('')
  return `<div class="sbs-row"><span style="${BLUE}">${words(first)}${cols}</span></div>`
}

/** Lines starting with "- ", cut at each " | ". */
function lines(text, file, parts, example) {
  return text
    .split('\n')
    .filter((l) => l.trim())
    .map((l) => {
      const cells = l
        .replace(/^\s*-\s+/, '')
        .split(' | ')
        .map((c) => c.trim())
      if (!/^\s*-\s/.test(l) || cells.length !== parts || cells.some((c) => !c))
        throw new Error(
          `content/${file}: write each line like\n  ${example}\nThis one differs:\n  ${l}`
        )
      return cells
    })
}

const slug = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

const plain = (text) =>
  text
    .split(/\n\s*\n/)
    .map(words)
    .join('<br /><br />')
    .replaceAll('\n', '<br />')

/** What each file in content/ fills in: { mark: html }. */
const FILES = {
  'contact-notice.md': (t) => ({ 'contact-notice': plain(t) }),
  'meet-notice.md': (t) => ({ 'meet-notice': plain(t) }),
  'hours.md': (t, f) => ({
    hours: lines(t, f, 1, '- Monday: 9:00am – 7:00pm')
      .map(
        ([day]) =>
          `<p style="text-align: center;"><strong><span style="font-family: Philosopher; ${BLUE} font-size: large;">${words(day)}</span></strong></p>`
      )
      .join('\n'),
  }),
  'specials.md': (t, f) => ({
    specials: t.trim()
      ? lines(t, f, 3, '- Referral Program | Ongoing | Save $10 off your next service.')
          .map(([name, ...rest]) => row(name, rest))
          .join('\n<hr>\n')
      : `<p style="${BLUE}">No specials right now. Please check back soon.</p>`,
  }),
  'prices.md': (t, f) => {
    const made = {}
    for (const part of t.split(/^## /m).slice(1)) {
      const at = part.indexOf('\n')
      made[`prices-${slug(part.slice(0, at))}`] = lines(
        part.slice(at),
        f,
        2,
        '- $35.00 | Shear Cut'
      )
        .map(([price, service]) => row(price, [service]))
        .join('\n')
    }
    return made
  },
}

/** The file without its "# " help lines. */
const read = (name) =>
  readFileSync(join(ROOT, 'content', name), 'utf8')
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .filter((l) => !/^#\s/.test(l))
    .join('\n')
    .trim()

export function loadEdits() {
  const edits = {}
  for (const [name, make] of Object.entries(FILES)) Object.assign(edits, make(read(name), name))
  return edits
}

export function applyEdits(html, edits, used = new Set()) {
  return html.replace(/<!-- edit:([\w-]+) -->[\s\S]*?<!-- \/edit:\1 -->/g, (_, mark) => {
    if (!(mark in edits))
      throw new Error(
        mark.startsWith('prices-')
          ? `content/prices.md: the heading for "${mark.slice(7)}" is missing. Each "## " heading is a tab on the page, so keep them as they were`
          : `nothing in content/ fills the place called "${mark}"`
      )
    used.add(mark)
    return edits[mark]
  })
}

const banner = (text) =>
  `<div role="region" aria-label="Announcement" style="background:#243166;color:#fff;text-align:center;padding:10px 16px;font-size:16px;line-height:1.5">${words(text).replaceAll(TEAL, 'color:#fff;text-decoration:underline;')}</div>`

function main(out) {
  const edits = loadEdits()
  const announcement = read('announcement.md')
  const used = new Set()
  let pages = 0
  for (const entry of readdirSync(out, { recursive: true })) {
    const name = String(entry)
    if (!name.endsWith('.html') || name.startsWith('_next')) continue
    const file = join(out, name)
    const before = readFileSync(file, 'utf8')
    let after = applyEdits(before, edits, used)
    if (announcement) after = after.replace(/<body[^>]*>/, (m) => m + banner(announcement))
    if (after === before) continue
    writeFileSync(file, after)
    pages++
  }
  const extra = Object.keys(edits).filter((m) => !used.has(m))
  if (extra.length)
    throw new Error(
      `content/prices.md: there is no tab on the page for ${extra.join(', ')}. Keep the "## " headings as they were`
    )
  console.log(`[apply-edits] ${pages} pages updated from content/`)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const out = resolve(process.argv[2] ?? 'out')
  try {
    if (!existsSync(out)) throw new Error(`there is no folder ${relative(process.cwd(), out)}`)
    main(out)
  } catch (error) {
    console.error(`\nThe website was not built.\n${error.message}\n`)
    process.exit(1)
  }
}
