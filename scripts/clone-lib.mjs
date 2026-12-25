// Shared helpers for the static copy's build scripts: a small, forgiving HTML
// tree (with source offsets, so pages can be edited without reformatting them)
// and readers for WordPress post pages. Node built-ins only.
import { readdirSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

export const SITE = 'https://stylesbysheba.com'
/** A post address: /2020/05/14/covid-19-update-2/ */
export const POST_PATH = /(?:^|\/)(\d{4}\/\d{2}\/\d{2}\/[^/?#"'\s&]+)/
const POST_URL = /^\/(\d{4})\/(\d{2})\/(\d{2})\/[^/]+\/$/

// ---------------------------------------------------------------- HTML tree
const VOID = new Set(
  'area base br col embed hr img input link meta param source track wbr'.split(' ')
)
const RAW = new Set(['script', 'style', 'textarea', 'title'])
const CLOSES_P = new Set(
  'address article aside blockquote div dl fieldset footer form h1 h2 h3 h4 h5 h6 header hr main nav ol p pre section table ul'.split(
    ' '
  )
)
const SELF_NEST = { li: 'ul ol', option: 'select', tr: 'table', td: 'tr table', th: 'tr table' }

const ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', ndash: '–', mdash: '—',
  lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', laquo: '«', raquo: '»', bull: '•', middot: '·',
  copy: '©', reg: '®', trade: '™', eacute: 'é', deg: '°', frac12: '½',
} // prettier-ignore

export const decode = (s) =>
  s.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (all, hex, dec, name) => {
    if (name) return ENTITIES[name] ?? ENTITIES[name.toLowerCase()] ?? all
    const code = parseInt(hex || dec, hex ? 16 : 10)
    return code > 0 && code <= 0x10ffff ? (code === 160 ? ' ' : String.fromCodePoint(code)) : all
  })

export const escapeHtml = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  )

/** Nodes: { tag, attrs, children, parent, start, openEnd, closeStart, end } or { text, start, end }. */
export function parse(html) {
  const root = { tag: '#root', attrs: {}, children: [], parent: null, start: 0, openEnd: 0 }
  let cur = root
  const close = (node, closeStart, end) => {
    for (let n = cur; n !== node; n = n.parent) n.closeStart = n.end = closeStart
    node.closeStart = closeStart
    node.end = end
    cur = node.parent
  }
  const addText = (from, to) => {
    if (to > from)
      cur.children.push({ text: html.slice(from, to), parent: cur, start: from, end: to })
  }
  const token =
    /<!--[\s\S]*?(?:-->|$)|<[!?][^>]*>|<(\/?)([a-zA-Z][^\s/>]*)((?:"[^"]*"|'[^']*'|[^"'>])*)>/g
  let last = 0
  let m
  while ((m = token.exec(html))) {
    addText(last, m.index)
    last = token.lastIndex
    if (!m[2]) continue
    const tag = m[2].toLowerCase()
    if (m[1]) {
      let open = cur
      while (open && open.tag !== tag) open = open.parent
      if (open?.parent) close(open, m.index, last)
      continue
    }
    if (CLOSES_P.has(tag) && cur.tag === 'p') close(cur, m.index, m.index)
    if (SELF_NEST[tag]) {
      const stop = SELF_NEST[tag].split(' ')
      let open = cur
      while (open && open.tag !== tag && !stop.includes(open.tag)) open = open.parent
      if (open?.tag === tag) close(open, m.index, m.index)
    }
    const attrs = {}
    for (const a of m[3].matchAll(/([^\s=/"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"']+)))?/g)) {
      const name = a[1].toLowerCase()
      if (!(name in attrs)) attrs[name] = decode(a[2] ?? a[3] ?? a[4] ?? '')
    }
    const node = { tag, attrs, children: [], parent: cur, start: m.index, openEnd: last }
    cur.children.push(node)
    if (VOID.has(tag)) {
      node.closeStart = node.end = last
      continue
    }
    cur = node
    if (RAW.has(tag)) {
      const rest = html.slice(last)
      const at = rest.search(new RegExp(`</${tag}\\s*>`, 'i'))
      const stop = at < 0 ? html.length : last + at
      addText(last, stop)
      const end = at < 0 ? stop : html.indexOf('>', stop) + 1
      close(node, stop, end)
      last = token.lastIndex = end
      if (at < 0) break
    }
  }
  addText(last, html.length)
  while (cur) {
    cur.closeStart = cur.end = html.length
    cur = cur.parent
  }
  return root
}

export function* walk(node) {
  yield node
  for (const child of node.children ?? []) yield* walk(child)
}
export const findAll = (node, test) => {
  const out = []
  for (const n of walk(node)) if (n.tag && n !== node && test(n)) out.push(n)
  return out
}
export const find = (node, test) => {
  for (const n of walk(node)) if (n.tag && n !== node && test(n)) return n
}
export const up = (node, test) => {
  for (let n = node; n; n = n.parent) if (n.tag && test(n)) return n
}
/** "class id" of a node, padded so names can be matched as whole words. */
export const names = (n) => ` ${n.attrs.class ?? ''} ${n.attrs.id ?? ''} `.replace(/\s+/g, ' ')
export const label = (n) =>
  `<${n.tag}${n.attrs.id ? ` id="${n.attrs.id}"` : ''}${n.attrs.class ? ` class="${n.attrs.class}"` : ''}>`

const INLINE = new Set('a abbr b em font i small span strong sub sup u mark'.split(' '))
const NO_TEXT = new Set('script style noscript template svg iframe select button form'.split(' '))
export function textOf(node, skip = () => false) {
  let out = ''
  const add = (n) => {
    if (n.text !== undefined) out += n.text
    else if (!NO_TEXT.has(n.tag) && !skip(n)) {
      const gap = INLINE.has(n.tag) ? '' : ' '
      out += gap
      n.children.forEach(add)
      out += gap
    }
  }
  node.children.forEach(add)
  return decode(out).replace(/\s+/g, ' ').trim()
}

/** Applies [start, end, replacement] edits to a string. */
export function applyEdits(html, edits) {
  let out = html
  for (const [start, end, text] of [...edits].sort((a, b) => b[0] - a[0]))
    out = out.slice(0, start) + text + out.slice(end)
  return out
}

// ---------------------------------------------------------------- page parts
const CHROME = / (?:\S*sidebar\S*|widget|widget_\S+|\S*menu\S*) /i
const inChrome = (n) =>
  up(
    n,
    (x) =>
      ['header', 'footer', 'aside', 'nav'].includes(x.tag) ||
      (x.tag !== 'body' && CHROME.test(names(x)))
  )
// The page's own footer or header, not one that belongs to a post card.
const outsideArticle = (n) => !up(n.parent, (x) => x.tag === 'article' || x.tag === 'li')
const FOOTER =
  / (?:site[-_]?|page[-_]?|main[-_]?)?(?:footer|colophon)(?:[-_](?:area|section|wrap|widgets?))? /i
/** The page's footers in order. A copy can have two: the theme's, which may be a plain
 *  <div id="footer">, and the Free For Charity line that is added below it. */
export const siteFooters = (root) =>
  findAll(
    root,
    (n) => (n.tag === 'footer' || FOOTER.test(names(n))) && n.tag !== 'body' && outsideArticle(n)
  )
export const siteHeader = (root) =>
  find(root, (n) => n.tag === 'header' && outsideArticle(n)) ??
  find(root, (n) => /^(site[-_]?)?(header|masthead)$/i.test(n.attrs.id ?? ''))

const ancestors = (n) => {
  const out = []
  for (let x = n; x; x = x.parent) out.push(x)
  return out
}
export function commonAncestor(nodes) {
  const rest = nodes.slice(1).map((n) => new Set(ancestors(n)))
  return ancestors(nodes[0]).find((a) => rest.every((s) => s.has(a)))
}

/** Post cards on a list page, and the element that holds them all. */
export function postCards(root) {
  const byPost = new Map()
  for (const a of findAll(root, (n) => n.tag === 'a')) {
    const path = (a.attrs.href ?? '').split(/[?#]/)[0].match(POST_PATH)?.[1]
    if (!path || inChrome(a)) continue
    if (!byPost.has(path)) byPost.set(path, [])
    byPost.get(path).push(a)
  }
  if (byPost.size < 2) return { cards: [], list: null }
  const cards = [...byPost].map(([path, links]) => {
    let card = links[0]
    const alone = (n) =>
      findAll(n, (x) => x.tag === 'a').every((x) => {
        const other = (x.attrs.href ?? '').split(/[?#]/)[0].match(POST_PATH)?.[1]
        return !other || other === path
      })
    while (card.parent && card.parent.tag !== 'body' && alone(card.parent)) card = card.parent
    return card
  })
  return { cards, list: commonAncestor(cards) }
}

// ---------------------------------------------------------------- pages on disk
/** Every page folder's index.html under `dir`: { file, url }. */
export function pageFiles(dir) {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && e.name === 'index.html')
    .map((e) => {
      const file = join(e.parentPath, e.name)
      const path = relative(dir, e.parentPath).split(sep).join('/')
      return { file, url: path ? `/${path}/` : '/' }
    })
}

const SKIP_TOP =
  /^(?:_.*|\..*|wp-.*|category|tag|author|page|feed|comments|search|404|not-found|fonts\.(?:googleapis|gstatic)\.com)$/i
/** 'post', 'page', or null for lists, archives and everything WordPress search leaves out. */
export function pageKind(url) {
  if (POST_URL.test(url)) return 'post'
  const parts = url.split('/').filter(Boolean)
  if (/^\d{4}$/.test(parts[0] ?? '')) return null // year, month and day archives, attachments
  if (SKIP_TOP.test(parts[0] ?? '') || /\.[a-z]{2,}$/i.test(parts[0] ?? '')) return null
  if (parts.some((p) => /^(?:page|feed|embed|amp|trackback|comment-page-\d+)$/i.test(p)))
    return null
  return 'page'
}

// ---------------------------------------------------------------- reading a post
const JUNK =
  / (?:\S*addtoany\S*|a2a_\S+|\S*sharedaddy\S*|sd-\S+|\S*share\S*|\S*social\S*|jp-\S+|\S*related\S*|comments?|comments?[-_]\S+|respond|\S*breadcrumb\S*|\S*pagination\S*|\S*pager\S*|\S*(?:post|nav|page)[-_]?(?:navigation|nav|links)|\S*author[-_]?(?:box|bio|info)\S*|screen-reader-text|(?:\S+[-_])?meta(?:[-_]\S+)?|\S*cat-links\S*|\S*sidebar\S*|likes?-\S+|post_next_prev_con|about_auther|small_title|tags_con) /i
const isJunk = (n) =>
  ['aside', 'nav', 'footer', 'header'].includes(n.tag) ||
  n.attrs.id === 'ffc-cookie-notice' ||
  JUNK.test(names(n).replace(/ (?:category|tag)-\S+/g, ''))

const BODY_TESTS = [
  (n) => / (?:entry-content|post-content|post_content|blog_post_content|single_content|article-content) /i.test(names(n)),
  (n) => n.attrs.itemprop === 'articleBody',
  (n) => n.tag === 'article',
  (n) => / (?:hentry|type-post|type-page|post-\d+) /.test(names(n)) && n.tag !== 'body',
  (n) => n.tag === 'main' || n.attrs.role === 'main',
  (n) => / (?:main-content|content_section|site-content|content) /i.test(names(n)),
] // prettier-ignore

function bodyNode(root) {
  const inBody = find(root, (n) => n.tag === 'body') ?? root
  let empty
  for (const test of BODY_TESTS) {
    const node = find(inBody, (n) => test(n) && !inChrome(n))
    if (node && textOf(node, isJunk)) return node
    empty ??= node
  }
  // A post with no words stays empty rather than taking on its menu and footer.
  return empty ?? inBody
}

const metaContent = (root, key) =>
  find(root, (n) => n.tag === 'meta' && (n.attrs.property === key || n.attrs.name === key))?.attrs
    .content

export const splitTitle = (t) => t.split(/\s+[|–—»-]\s+/)

/** Everything the scripts need from one page. `siteNames` are endings to take off titles. */
export function readPage(html, url, siteNames = []) {
  const root = parse(html)
  const strip = (raw) => {
    let t = raw.replace(/\s+/g, ' ').trim()
    for (const name of siteNames) {
      const m = t.match(/^(.*\S)\s+[|–—»-]\s+(.+)$/)
      if (m && m[2].toLowerCase() === name.toLowerCase()) t = m[1]
    }
    return t
  }
  const titleTag = find(root, (n) => n.tag === 'title' && !up(n, (x) => x.tag === 'svg'))
  const rawTitle = titleTag ? decode(titleTag.children.map((c) => c.text).join('')) : ''
  const named = strip(rawTitle || metaContent(root, 'og:title') || '')
  // Two old posts have no title, only the site's name after a dash.
  const title = /^[|–—»-]\s/.test(named) ? '' : named

  const kind = pageKind(url)
  const day = kind === 'post' ? url.slice(1, 11).replace(/\//g, '-') : ''
  const ld = html.match(/"datePublished"\s*:\s*"([^"]+)"/)?.[1]
  const stamps = [metaContent(root, 'article:published_time'), ld].filter((s) =>
    /^\d{4}-\d{2}-\d{2}/.test(s ?? '')
  )
  // The address holds the post's own day; a time stamp only breaks same-day ties.
  const stamp = day ? (stamps.find((s) => s.startsWith(day)) ?? day) : (stamps[0] ?? '')
  const date = stamp.slice(0, 10)
  const id = Number(
    html.match(/\b(?:postid|page-id)-(\d+)\b/)?.[1] ??
      html.match(/\bid=["']post-(\d+)["']/)?.[1] ??
      0
  )

  // A post has one text block; other pages may be built from several sections,
  // so take everything between the header and the footer.
  const body = kind === 'post' ? bodyNode(root) : (find(root, (n) => n.tag === 'body') ?? root)
  const outer = new Set([siteHeader(root), ...siteFooters(root)])
  const cards = new Set(kind === 'post' ? [] : postCards(root).cards)
  const sameAsTitle = (n) =>
    /^h[1-6]$/.test(n.tag) && textOf(n).toLowerCase() === title.toLowerCase()
  const text = textOf(
    body,
    (n) => isJunk(n) || outer.has(n) || cards.has(n) || (kind === 'post' && sameAsTitle(n))
  )
  const heading = title || text.split(' ').slice(0, 8).join(' ') || 'Untitled post'
  return { url, root, body, rawTitle, title: heading, date, stamp, id, text }
}

/** Site names that end page titles ("COVID-19 Update – Styles By Sheba"), most common first. */
export function commonTitleEndings(rawTitles) {
  const count = new Map()
  for (const t of rawTitles) {
    const parts = splitTitle(t.replace(/\s+/g, ' ').trim())
    if (parts.length > 1) count.set(parts.at(-1), (count.get(parts.at(-1)) ?? 0) + 1)
  }
  const enough = Math.max(2, rawTitles.length * 0.05)
  return [...count].filter(([, n]) => n >= enough).sort((a, b) => b[1] - a[1]).map(([t]) => t) // prettier-ignore
}

/** Newest first; same-day posts by time stamp, then by WordPress id. Undated pages last. */
export const newestFirst = (a, b) =>
  b.date.localeCompare(a.date) ||
  (b.stamp.length > 10 && a.stamp.length > 10 ? Date.parse(b.stamp) - Date.parse(a.stamp) : 0) ||
  b.id - a.id ||
  a.url.localeCompare(b.url)
