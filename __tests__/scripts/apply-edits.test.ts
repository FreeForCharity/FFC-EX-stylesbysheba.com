/** @jest-environment node */
import { spawnSync } from 'child_process'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'

const ROOT = join(__dirname, '..', '..')
const PAGES = ['services', 'contact', 'meet-ms-sheba']
let copy: string

beforeEach(() => {
  copy = mkdtempSync(join(tmpdir(), 'sbs-'))
  for (const dir of ['content', 'scripts'])
    cpSync(join(ROOT, dir), join(copy, dir), { recursive: true })
  for (const page of PAGES) {
    mkdirSync(join(copy, 'out', page), { recursive: true })
    cpSync(join(ROOT, 'public', page, 'index.html'), join(copy, 'out', page, 'index.html'))
  }
})
afterEach(() => rmSync(copy, { recursive: true, force: true }))

const edit = (name: string, change: (text: string) => string) => {
  const file = join(copy, 'content', name)
  writeFileSync(file, change(readFileSync(file, 'utf8')))
}
const build = () =>
  spawnSync('node', ['scripts/apply-edits.mjs', 'out'], { cwd: copy, encoding: 'utf8' })
const page = (name: string) => readFileSync(join(copy, 'out', name, 'index.html'), 'utf8')
const text = (html: string) =>
  html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#8211;/g, '–')
    .replace(/\s+/g, ' ')

it('changes no words while content/ is as it came from the live site', () => {
  const before = PAGES.map((name) => text(page(name)))
  expect(build().status).toBe(0)
  expect(PAGES.map((name) => text(page(name)))).toEqual(before)
  for (const name of PAGES) expect(page(name)).not.toContain('<!-- edit:')
})

it('shows a changed price, special, notice and announcement', () => {
  edit('prices.md', (t) => t.replace('- $35.00 | Shear Cut', '- $40.00 | Shear Cut'))
  edit('specials.md', () => '- New Year Special | January | Save $10. [Book](https://x.example/)')
  edit('contact-notice.md', () => '')
  edit('announcement.md', (t) => `${t}\nNow booking`)
  expect(build().status).toBe(0)
  expect(text(page('services'))).toContain('$40.00 Shear Cut')
  expect(text(page('services'))).not.toContain('HERSTORY')
  expect(page('services')).toContain('href="https://x.example/"')
  expect(text(page('contact'))).not.toContain('closed until further notice')
  for (const name of PAGES) expect(text(page(name))).toContain('Now booking')
})

it('shows what someone types as words, never as code', () => {
  edit('meet-notice.md', () => 'Open <script>alert(1)</script> [x](javascript:alert)')
  expect(build().status).toBe(0)
  expect(page('meet-ms-sheba')).toContain('Open &lt;script&gt;')
  expect(page('meet-ms-sheba')).not.toContain('href="javascript:')
})

it.each([
  [
    'a price without its divider',
    'prices.md',
    (t: string) => t.replace('- $35.00 | Shear Cut', '- $35.00 Shear Cut'),
    /content\/prices\.md: write each line like[\s\S]*- \$35\.00 Shear Cut/,
  ],
  [
    'a renamed heading',
    'prices.md',
    (t: string) => t.replace('## Barber Services', '## Barbering'),
    /content\/prices\.md: the heading for "barber-services" is missing/,
  ],
])('%s stops the build and says what to fix', (_name, file, change, message) => {
  edit(file, change)
  const run = build()
  expect(run.status).toBe(1)
  expect(run.stderr).toMatch(message)
})
