/**
 * Spielt eine Tageseinheit ohne Internet durch und prüft Neustart, Update, Backup und Layout bei 390 px.
 * Voraussetzung: npm run build, Playwright mit Chromium. Aufruf: npm run e2e [Ordner für Bildschirmfotos]
 */
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { extname, join } from 'node:path'
import assert from 'node:assert/strict'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const quran = require('quran-json/dist/quran.json')
const content = (n) => JSON.parse(readFileSync(new URL(`../content/${n}.json`, import.meta.url), 'utf8'))
const exercises = new Map([...content('grammar').flatMap((l) => l.exercises), ...content('turkish').exercises].map((e) => [e.id, e]))
const shots = process.argv[2]
if (shots) mkdirSync(shots, { recursive: true })

const root = mkdtempSync(join(tmpdir(), 'wurzel-e2e-'))
cpSync(new URL('../dist', import.meta.url), join(root, 'lernen'), { recursive: true })
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' }
let port = 0
const serve = () => new Promise((ok) => {
  const s = createServer((q, r) => {
    let p = join(root, new URL(q.url, 'http://x').pathname)
    if (p.endsWith('/')) p += 'index.html'
    if (!existsSync(p)) return r.writeHead(404).end()
    r.writeHead(200, { 'content-type': TYPES[extname(p)] ?? 'text/plain', 'cache-control': 'no-cache' }).end(readFileSync(p))
  }).listen(port, () => { port = s.address().port; ok(s) })
})
const stop = (s) => { s.closeAllConnections(); return new Promise((ok) => s.close(ok)) }

let server = await serve()
const url = `http://localhost:${port}/lernen/`
const profile = join(root, 'profil')
const launch = () => chromium.launchPersistentContext(profile, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'de-DE' })
let ctx = await launch(), page = ctx.pages()[0]
const errors = []
const watch = (p) => { p.on('pageerror', (e) => errors.push(e.message)); p.setDefaultTimeout(6000) }
watch(page)

const seen = new Set()
async function look(name) {
  if (seen.has(name)) return
  seen.add(name)
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  assert.ok(wide <= 0, `${name}: Seite ist ${wide} px zu breit`)
  const small = await page.$$eval('button, nav a, .list a', (els) => els.filter((e) => e.offsetParent && e.getBoundingClientRect().height < 43.5).map((e) => e.textContent))
  assert.deepEqual(small, [], `${name}: zu kleine Tippflächen`)
  for (const [ref, text] of await page.$$eval('[data-verse]', (els) => els.map((e) => [e.dataset.verse, e.textContent]))) {
    const [s, v] = ref.split(':')
    assert.equal(text, quran[s - 1].verses[v - 1].text, `${name}: Vers ${ref} weicht ab`)
  }
  assert.equal(await page.$$eval('.ar', (els) => els.filter((e) => e.dir !== 'rtl' || e.lang !== 'ar').length), 0)
  if (shots) await page.screenshot({ path: join(shots, `${name}.png`), animations: 'disabled' })
}
const click = (name, scope = page) => scope.getByRole('button', { name, exact: true }).click()

async function solve(wrongFirst) {
  const box = page.locator('[data-exercise]'), e = exercises.get(await box.getAttribute('data-exercise'))
  if (e.kind === 'input') { await box.locator('input').fill(wrongFirst ? 'falsch' : e.answer); await click('Prüfen') }
  else {
    const want = wrongFirst ? e.wrong[0] : e.answer
    const texts = await box.locator('.option').allTextContents()
    await box.locator('.option').nth(texts.findIndex((t) => t === want)).click()
  }
  await page.locator('.feedback strong').waitFor()
  assert.equal(await page.locator('.feedback strong').textContent(), wrongFirst ? 'Nicht richtig' : 'Richtig')
}
async function playStep() {
  const title = await page.locator('.session-top h1').textContent()
  let first = true
  for (let i = 0; i < 90; i++) {
    if (await page.locator('.finish').count() || (await page.locator('.session-top h1').textContent()) !== title) return title
    if (await page.getByRole('button', { name: 'Gemerkt' }).count()) { await look('neues-wort'); await click('Gemerkt') }
    else if (await page.getByRole('button', { name: 'Antwort zeigen' }).count()) {
      await look('frage'); await click('Antwort zeigen'); await look('antwort')
      await page.locator(first ? '.g1' : '.g3').click(); first = false
    }
    else if (await page.getByRole('button', { name: 'Zu den Übungen' }).count()) { await look('regeln'); await click('Zu den Übungen') }
    else if (await page.locator('[data-exercise]').count()) {
      const id = await page.locator('[data-exercise]').getAttribute('data-exercise')
      await solve(first); await look(first ? `uebung-falsch-${title}` : `uebung-richtig-${title}`)
      await page.locator('.feedback .primary').click()
      assert.ok(id); first = false
    }
    else if (await page.locator('.verse-study').count()) {
      await page.locator('.tap').nth(3).click(); await look('vers')
      await page.locator('textarea').fill('Im Namen Gottes'); await click('Vergleichen'); await look('vers-vergleich'); await click('Ja')
    }
    else if (await page.locator('.writing').count()) {
      await page.locator('textarea').fill('Dün işe gittim. Annemde geldi.'); await click('Prompt kopieren')
      await page.getByText('Kopiert. Füge').waitFor(); await look('schreiben')
      assert.match(await page.evaluate(() => navigator.clipboard.readText()), /Lektor für Türkisch[\s\S]*Annemde geldi/)
      await click('Fertig')
    }
    await page.waitForTimeout(15)
  }
  throw new Error(`${title} endet nicht`)
}
const dump = () => page.evaluate(() => new Promise((ok) => { const r = indexedDB.open('wurzel'); r.onsuccess = async () => {
  const db = r.result, out = {}
  for (const s of db.objectStoreNames) out[s] = await new Promise((d) => { const q = db.transaction(s).objectStore(s).getAll(); q.onsuccess = () => d(q.result) })
  db.close(); ok(out)
} }))

try {
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: `http://localhost:${port}` })
  await page.goto(url)
  await page.getByRole('heading', { name: 'Heute' }).waitFor()
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.waitForFunction(async () => (await caches.keys()).length > 0 && (await (await caches.open((await caches.keys())[0])).keys()).length >= 14)

  await stop(server); await ctx.setOffline(true)
  await page.reload()
  await page.getByRole('heading', { name: 'Heute' }).waitFor()
  await page.evaluate(() => document.fonts.load('20px "Wurzel Quran"', 'ب'))
  assert.ok(await page.evaluate(() => [...document.fonts].some((f) => f.family.includes('Wurzel Quran') && f.status === 'loaded')), 'Schrift fehlt offline')
  await look('heute')
  console.log('✓ startet ohne Internet, Schrift geladen')

  await click('Einheit starten')
  const played = [await playStep()]
  // Mitten in der Grammatik neu starten: Gelöstes darf nicht noch einmal kommen.
  await click('Zu den Übungen'); await solve(false); await page.locator('.feedback .primary').click()
  const left = await page.locator('.count').textContent()
  await page.reload()
  await page.locator('.count').waitFor()
  assert.equal(await page.locator('.count').textContent(), left)
  console.log('✓ Einheit geht nach Neustart an derselben Stelle weiter')
  while (!(await page.locator('.finish').count())) played.push(await playStep())
  assert.deepEqual(played, ['Neue Wörter', 'Grammatik', 'Vers', 'Türkisch', 'Schreibaufgabe'])
  await look('fertig'); await click('Zur Übersicht')
  await page.getByText('Lernserie: 1 Tag').waitFor(); await look('heute-fertig')
  console.log('✓ Einheit komplett ohne Internet gespielt:', played.join(', '))

  for (const [n, h] of [['woerter', 'arabisch/woerter'], ['wort', 'wort/nafs'], ['grammatik', 'arabisch/grammatik'], ['lektion', 'grammatik/plural'], ['verse', 'arabisch/verse'], ['tuerkisch', 'tuerkisch'], ['thema', 'tuerkisch/ki'], ['einstellungen', 'einstellungen'], ['quellen', 'quellen']]) {
    await page.evaluate((x) => { location.hash = `#/${x}` }, h); await page.waitForTimeout(60); await look(n)
  }
  await page.evaluate(() => { location.hash = '#/einstellungen' })
  await page.locator('input[type=range]').fill('1.8'); await click('Dunkel'); await page.waitForTimeout(80); await look('dunkel-gross')
  await page.evaluate(() => { location.hash = '#/wort/kafara' }); await page.waitForTimeout(80); await look('dunkel-wort')
  await page.evaluate(() => { location.hash = '#/vers/1:7' }); await page.waitForTimeout(80); await look('dunkel-vers')

  const before = await dump()
  await ctx.close(); ctx = await launch(); page = ctx.pages()[0]; watch(page)
  server = await serve()
  writeFileSync(join(root, 'lernen/index.html'), readFileSync(join(root, 'lernen/index.html'), 'utf8').replace('<title>', '<title>NEU '))
  const sw = join(root, 'lernen/sw.js')
  const changed = readFileSync(sw, 'utf8').replace(/((?:url:"index\.html",revision:")|(?:revision:"))([0-9a-f]+)("(?:,url:"index\.html")?)/g, (m) => (m.includes('index.html') ? m.replace(/[0-9a-f]{32}/, 'f'.repeat(32)) : m))
  assert.notEqual(changed, readFileSync(sw, 'utf8'), 'Update konnte nicht simuliert werden')
  writeFileSync(sw, changed)
  await page.goto(url)
  await page.getByText('Eine neue Version ist da').waitFor({ timeout: 15000 }); await look('update')
  await click('Aktualisieren'); await page.waitForFunction(() => document.title.startsWith('NEU'), null, { timeout: 15000 })
  await page.getByText('Lernserie: 1 Tag').waitFor()
  assert.deepEqual(await dump(), before)
  console.log('✓ Fortschritt nach Browser-Neustart und Update unverändert')

  await page.evaluate(() => { location.hash = '#/einstellungen' })
  // Auf dem Desktop-Weg prüfen (Download statt Teilen-Menü).
  await page.evaluate(() => { navigator.canShare = () => false })
  const [dl] = await Promise.all([page.waitForEvent('download'), click('Fortschritt exportieren')])
  const file = join(root, 'backup.json'); await dl.saveAs(file)
  const other = await chromium.launch(), p2 = await other.newPage({ viewport: { width: 390, height: 844 } })
  await p2.goto(url + '#/einstellungen'); await p2.locator('input[type=file]').setInputFiles(file)
  await click('Ersetzen', p2); await p2.getByText('Backup importiert.').waitFor()
  await p2.goto(url + '#/heute'); await p2.getByText('Lernserie: 1 Tag').waitFor(); await other.close()
  console.log('✓ Backup auf ein zweites Gerät übertragen')

  // Morgen: beide Richtungen fällig.
  await page.clock.setFixedTime(new Date(Date.now() + 864e5))
  await page.goto(url + '#/heute'); await page.reload()
  await click('Einheit starten'); await page.locator('.review').waitFor()
  const directions = new Set()
  for (let i = 0; i < 60 && (await page.locator('.session-top h1').textContent()) === 'Wiederholen'; i++) {
    directions.add((await page.locator('.review').getAttribute('data-card')).split(':')[1])
    await click('Antwort zeigen'); await page.locator('.g4').click(); await page.waitForTimeout(20)
  }
  assert.ok(directions.has('de-ar'), 'Deutsch → Arabisch fehlt am nächsten Tag')
  console.log('✓ am nächsten Tag kommen Wiederholungen, Richtungen:', [...directions].join(', '))
  assert.deepEqual(errors, [])
  console.log(`✓ ${seen.size} Ansichten bei 390 px geprüft, keine Fehler`)
} catch (e) {
  if (shots) await page.screenshot({ path: join(shots, 'FEHLER.png') }).catch(() => {})
  console.error(errors); throw e
} finally {
  await ctx.close().catch(() => {}); if (server.listening) await stop(server); rmSync(root, { recursive: true, force: true })
}
