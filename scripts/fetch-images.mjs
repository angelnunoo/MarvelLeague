// Busca en Wikimedia Commons imágenes con licencia libre de cada personaje (cosplay, figuras, trajes expuestos).
// Escribe candidatas en el archivo indicado; la elección se hace a mano mirándolas y solo las elegidas se copian a src/content/art.json.
import { readFileSync, writeFileSync } from 'node:fs'
const agent = { 'User-Agent': 'MarvelLeagueFanProject/1.0 (proyecto de aficionados)' }
const characters = JSON.parse(readFileSync('src/content/characters.json', 'utf8'))
const free = /^(CC BY(-SA)? [\d.]+|CC0|Public domain)/i
const text = value => (value ?? '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim()
const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
async function search(query) {
  const params = new URLSearchParams({ format: 'json', action: 'query', generator: 'search', gsrsearch: 'filetype:bitmap ' + query,
    gsrnamespace: '6', gsrlimit: '12', prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: '320' })
  for (let attempt = 0; attempt < 8; attempt++) {
    const response = await fetch('https://commons.wikimedia.org/w/api.php?' + params, { headers: agent })
    const data = response.ok ? await response.json() : { error: true }
    if (!data.error) return Object.values(data.query?.pages ?? {}).sort((a, b) => a.index - b.index)
    await wait(Number(response.headers.get("retry-after") ?? 0) * 1000 || 10000 * (attempt + 1))
  }
  throw new Error('Commons no responde: ' + query)
}
const candidates = (() => { try { return JSON.parse(readFileSync(process.argv[2], 'utf8')) } catch { return {} } })()
for (const item of characters) {
  if (candidates[item.id]) continue
  const name = item.name.replace(/\s*\(.*\)/, '')
  const found = []
  for (const query of [`"${name}" cosplay`, `"${name}" Marvel`]) {
    for (const page of await search(query)) {
      const info = page.imageinfo?.[0]
      const meta = info?.extmetadata
      const about = page.title + ' ' + text(meta?.ImageDescription?.value) + ' ' + text(meta?.Categories?.value)
      if (!info || !free.test(meta?.LicenseShortName?.value ?? '') || meta.NonFree?.value === 'true') continue
      if (!about.toLowerCase().replaceAll('-', ' ').includes(name.toLowerCase().replaceAll('-', ' '))) continue
      if (found.some(entry => entry.source === info.descriptionurl)) continue
      found.push({ src: info.thumburl.replace(/\?utm_.*$/, ''), author: text(meta.Artist?.value).slice(0, 120) || 'Autor desconocido',
        license: meta.LicenseShortName.value, source: info.descriptionurl, title: page.title })
    }
    await wait(1200)
    if (found.length >= 5) break
  }
  candidates[item.id] = found.slice(0, 5)
  writeFileSync(process.argv[2], JSON.stringify(candidates))
}
writeFileSync(process.argv[2], JSON.stringify(candidates))
console.log('con candidatas:', Object.values(candidates).filter(list => list.length).length, 'de', characters.length)
console.log('sin ninguna:', characters.filter(item => !candidates[item.id].length).map(item => item.id).join(', '))
