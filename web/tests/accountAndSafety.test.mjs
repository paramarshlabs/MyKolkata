// Account deletion, and reporting and blocking on the story wall.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { eraseAccount } from '../lib/account/erase.ts'
import { createStoryHandlers, REPORTS_PER_HOUR } from '../lib/stories/stories.ts'

function steps(failing) {
  const done = []
  const step = (name) => async (userId) => {
    if (name === failing) throw new Error('boom')
    done.push(`${name}:${userId}`)
  }
  const names = ['datingProfile', 'stories', 'pinReports', 'placeInteractions', 'profilePhoto', 'account']
  return { done, all: Object.fromEntries(names.map((n) => [n, step(n)])) }
}

test('deleting an account needs a session and a server that can finish', async () => {
  const s = steps()
  assert.equal((await eraseAccount(null, s.all)).status, 401)
  assert.equal((await eraseAccount('u1', null)).status, 503)
  assert.deepEqual(s.done, [])
})

test('everything is deleted, and the sign-in goes last', async () => {
  const s = steps()
  assert.equal((await eraseAccount('u1', s.all)).status, 204)
  assert.equal(s.done.length, 6)
  assert.equal(s.done.at(-1), 'account:u1')
})

test('a failure part-way keeps the account, so it can be tried again', async () => {
  const s = steps('stories')
  assert.equal((await eraseAccount('u1', s.all)).status, 500)
  assert.deepEqual(s.done, ['datingProfile:u1'])
})

const NOW = new Date('2026-12-26T10:00:00+05:30')
const story = (id, authorId) => ({ id, authorId, title: id, story: 'words', externalUrl: null, createdAt: NOW, expiresAt: new Date(NOW.getTime() + 3_600_000) })

function wall() {
  const rows = [story('a', 'writer'), story('b', 'writer'), story('c', 'other')]
  const blocks = []
  const reports = []
  const handlers = createStoryHandlers({
    listActive: async () => rows,
    findActive: async (id) => rows.find((r) => r.id === id) ?? null,
    blockedBy: async (userId) => blocks.filter(([by]) => by === userId).map(([, who]) => who),
    block: async (by, who) => { blocks.push([by, who]) },
    report: async (by, row) => { reports.push([by, row.id]) },
  }, () => NOW)
  return { handlers, blocks, reports }
}
const ids = async (res) => (await res.json()).stories.map((s) => s.id)

test('blocking a writer hides all their stories from that reader only', async () => {
  const { handlers } = wall()
  assert.equal((await handlers.BLOCK('reader', 'a')).status, 204)
  assert.deepEqual(await ids(await handlers.GET('reader')), ['c'])
  assert.deepEqual(await ids(await handlers.GET('someone')), ['a', 'b', 'c'])
})

test('a report records the story; your own and missing ones are refused', async () => {
  const { handlers, reports, blocks } = wall()
  assert.equal((await handlers.REPORT(null, 'a')).status, 401)
  assert.equal((await handlers.REPORT('writer', 'a')).status, 404)
  assert.equal((await handlers.BLOCK('writer', 'a')).status, 404)
  assert.equal((await handlers.REPORT('reader', 'nope')).status, 404)
  assert.equal((await handlers.REPORT('reader', 'a')).status, 204)
  assert.deepEqual(reports, [['reader', 'a']])
  assert.deepEqual(blocks, [])
})

test('reports are rate limited', async () => {
  const { handlers } = wall()
  for (let i = 0; i < REPORTS_PER_HOUR; i++) await handlers.REPORT('reader', 'a')
  assert.equal((await handlers.REPORT('reader', 'a')).status, 429)
})
