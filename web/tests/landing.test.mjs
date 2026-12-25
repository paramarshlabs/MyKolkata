import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'

const landing = new URL('../../landing/', import.meta.url)
const html = readFileSync(new URL('index.html', landing), 'utf8')

test('every download button on the landing page goes to the releases page', () => {
  const links = [...html.matchAll(/<a class="btn btn--download[^"]*" href="([^"]+)"/g)].map((m) => m[1])
  assert.equal(links.length, 3, 'nav, hero and closing')
  for (const href of links) assert.equal(href, 'https://github.com/paramarshlabs/MyKolkata/releases')
})

test('the landing page does not link to a Play listing that does not exist yet', () => {
  assert.doesNotMatch(html, /href="https:\/\/play\.google\.com/)
  assert.match(html, /Soon on Google Play/)
})

test('every image and font the landing page names is in the folder', () => {
  const named = [...html.matchAll(/(?:src|href|content)="(?:https:\/\/www\.mykolkata\.life\/)?(assets\/[^"$]+)"|url\('(assets\/[^']+)'\)/g)]
  assert.ok(named.length > 10)
  for (const [, attribute, css] of named) assert.ok(existsSync(new URL(attribute ?? css, landing)), attribute ?? css)
})

test('old web app links on the landing domain are forwarded to the web app', () => {
  const [redirect] = JSON.parse(readFileSync(new URL('vercel.json', landing), 'utf8')).redirects
  const source = new RegExp(`^/${redirect.source.slice('/:path('.length, -1)}$`)
  for (const path of ['/privacy', '/delete-account', '/share', '/auth/callback']) assert.match(path, source)
  for (const path of ['/', '/assets/img/og.jpg']) assert.doesNotMatch(path, source)
  assert.equal(redirect.destination, 'https://mykolkata.vercel.app/:path')
})
