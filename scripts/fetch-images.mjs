// Busca para cada intérprete su foto principal de Wikipedia y conserva solo las de Wikimedia Commons con licencia libre.
// No descarga imágenes: guarda la dirección en miniatura, el autor, la licencia y la página de origen.
import { readFileSync, writeFileSync } from 'node:fs'
const agent = { 'User-Agent': 'MarvelLeagueFanProject/1.0 (proyecto de aficionados)' }
const api = async (host, params) => (await fetch(`https://${host}/w/api.php?format=json&origin=*&` + new URLSearchParams(params), { headers: agent })).json()
const characters = JSON.parse(readFileSync('src/content/characters.json', 'utf8'))
const actors = [...new Set(characters.map(item => item.actor))]
const files = new Map()
for (let i = 0; i < actors.length; i += 20) {
  const batch = actors.slice(i, i + 20)
  const data = await api('en.wikipedia.org', { action: 'query', prop: 'pageimages', piprop: 'name', redirects: '1', titles: batch.join('|') })
  const redirect = new Map([...(data.query.redirects ?? []), ...(data.query.normalized ?? [])].map(item => [item.from, item.to]))
  const byTitle = new Map(Object.values(data.query.pages).map(page => [page.title, page.pageimage]))
  for (const actor of batch) {
    let title = actor
    for (let n = 0; n < 3; n++) title = redirect.get(title) ?? title
    if (byTitle.get(title)) files.set(actor, byTitle.get(title))
  }
}
const free = /^(CC BY(-SA)? [\d.]+|CC0|Public domain|PD)/i
const info = new Map()
const names = [...new Set(files.values())]
for (let i = 0; i < names.length; i += 20) {
  const batch = names.slice(i, i + 20).map(name => 'File:' + name.replaceAll('_', ' '))
  const data = await api('commons.wikimedia.org', { action: 'query', prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: '320', titles: batch.join('|') })
  for (const page of Object.values(data.query.pages)) {
    const meta = page.imageinfo?.[0]
    if (!meta) continue
    const license = meta.extmetadata?.LicenseShortName?.value ?? ''
    if (!free.test(license) || meta.extmetadata?.NonFree?.value === 'true') continue
    const text = value => (value ?? '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim()
    info.set(page.title.replace(/^File:/, '').replaceAll(' ', '_'), {
      src: meta.thumburl, author: text(meta.extmetadata?.Artist?.value).slice(0, 120) || 'Autor desconocido',
      license, source: meta.descriptionurl,
    })
  }
}
const manifest = {}
const missing = []
for (const item of characters) {
  const found = info.get((files.get(item.actor) ?? '').replaceAll(' ', '_'))
  if (found) manifest[item.id] = found
  else missing.push(item.actor)
}
writeFileSync('src/content/art.json', JSON.stringify(manifest, null, 1) + '\n')
console.log('con foto libre:', Object.keys(manifest).length, 'de', characters.length)
console.log('sin foto libre:', missing.join(', '))
console.log('licencias:', [...new Set(Object.values(manifest).map(item => item.license))].join(' · '))
