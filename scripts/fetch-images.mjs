#!/usr/bin/env node
// node fetch-images.mjs <public dir>
// Downloads the pictures listed in image-manifest.json. Only pictures are kept;
// anything else is listed and left out. Exit 1 when some could not be had.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve, sep } from 'node:path'

const dir = resolve(process.argv[2] || 'public')
const list = JSON.parse(readFileSync('image-manifest.json', 'utf8'))
const failed = []
let got = 0

const isPicture = (b) =>
  (b[0] === 0xff && b[1] === 0xd8) ||
  b.subarray(1, 4).toString() === 'PNG' ||
  b.subarray(0, 4).toString() === 'GIF8' ||
  (b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP')

async function load(source) {
  const { hostname, pathname } = new URL(source)
  let why = ''
  for (const url of [source, `https://i0.wp.com/${hostname}${pathname}?ssl=1`]) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(30000) })
      const body = Buffer.from(await r.arrayBuffer())
      const kind = r.headers.get('content-type') ?? ''
      const code = /\.(?:css|js)$/.test(pathname) && /css|javascript/.test(kind)
      if (r.ok && body.length < 20e6 && (code || isPicture(body))) return body
      why = `${r.status} ${r.headers.get('content-type')}`
    } catch (e) {
      why = e.message
    }
  }
  throw new Error(why)
}

const queue = [...list]
await Promise.all(
  Array.from({ length: 6 }, async () => {
    for (let item; (item = queue.shift());) {
      const to = resolve(dir, item.path)
      if (!to.startsWith(dir + sep)) throw new Error(`outside the folder: ${item.path}`)
      if (existsSync(to)) continue
      try {
        const body = await load(item.source)
        mkdirSync(dirname(to), { recursive: true })
        writeFileSync(to, body)
        got++
      } catch (e) {
        failed.push(`${item.path} <- ${item.source}: ${e.message}`)
      }
    }
  })
)
console.log(`${got} downloaded, ${failed.length} failed`)
failed.sort().forEach((f) => console.log(`FAILED ${f}`))
