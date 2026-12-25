// Builds out/search-index.json from the exported pages, so the site search
// (public/search/) works on a static host. Runs after `next build`, before
// apply-base-path.mjs. Usage: node scripts/build-search-index.mjs [out dir]
//
// Entry: { url, title, date, text, more }.
// - text: the first TEXT_CAP characters. Enough for the excerpt, for phrase
//   searches, and for whole short posts.
// - more: each further word of a long page once, and only if `text` does not
//   hold it. So every word on a page can still be found, without its full text;
//   only an exact "quoted phrase" beyond the cap is missed.
import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import {
  commonTitleEndings,
  decode,
  newestFirst,
  pageFiles,
  pageKind,
  readPage,
} from './clone-lib.mjs'

export const TEXT_CAP = Number(process.env.SEARCH_TEXT_CAP) || 1200

export function capText(full, cap = TEXT_CAP) {
  if (full.length <= cap) return { text: full }
  const text = full.slice(0, cap).replace(/\s+\S*$/, '')
  const have = text.toLowerCase()
  const more = new Set()
  for (const w of full
    .slice(text.length)
    .toLowerCase()
    .match(/[\p{L}\p{N}][\p{L}\p{N}'’.@-]*[\p{L}\p{N}]/gu) ?? [])
    if (!have.includes(w)) more.add(w)
  return more.size ? { text, more: [...more].join(' ') } : { text }
}

// The theme prints a comment count and the title above the page text.
function withoutTitle(text, title) {
  const rest = text.replace(/^0 /, '')
  return rest.startsWith(title) ? rest.slice(title.length).trim() || title : rest
}

export function buildIndex(dir) {
  const files = pageFiles(dir).filter(({ url }) => pageKind(url))
  const pages = files.map(({ file, url }) => ({ url, html: readFileSync(file, 'utf8') }))
  const endings = commonTitleEndings(
    pages.map((p) => p.html.match(/<title[^>]*>([^<]*)/i)?.[1] ?? '').map(decode)
  )
  return pages
    .map(({ url, html }) => ({ url, ...readPage(html, url, endings) }))
    .filter((p) => p.title)
    .sort(newestFirst)
    .map(({ url, title, date, text }) => ({
      url,
      title,
      date,
      ...capText(withoutTitle(text, title)),
    }))
}

function main() {
  const out = resolve(process.argv[2] ?? 'out')
  const index = buildIndex(out)
  const json = JSON.stringify(index)
  writeFileSync(join(out, 'search-index.json'), json)
  const posts = index.filter((p) => pageKind(p.url) === 'post').length
  const kb = Math.round(Buffer.byteLength(json) / 1024)
  console.log(`search-index.json: ${posts} posts, ${index.length - posts} pages, ${kb} KB`)
  const empty = index.filter((p) => !p.text).map((p) => p.url)
  if (empty.length) console.log(`  no text found on: ${empty.join(' ')}`)
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main()
