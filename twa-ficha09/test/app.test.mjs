// test/app.test.mjs — bónus C: testes sem segundo terminal. `npm test` (node --test).
// Importa a app (o app.js não chama listen) e abre-a numa porta livre (listen(0)).
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { app } from '../src/app.js'

let server
let base
const json = { 'Content-Type': 'application/json' }

before(async () => {
  server = app.listen(0)
  await new Promise((resolve) => server.once('listening', resolve))
  base = `http://localhost:${server.address().port}/api`
})

after(() => server.close())

test('GET /api/items devolve a lista', async () => {
  const res = await fetch(`${base}/items`)
  assert.equal(res.status, 200)
  assert.equal((await res.json()).length, 10)
})

test('POST com dados maus → 400 com uma mensagem por campo', async () => {
  const res = await fetch(`${base}/items`, {
    method: 'POST', headers: json,
    body: JSON.stringify({ name: ' ab', price: 'free', category: 'toy', id: 1, foo: 1 }),
  })
  assert.equal(res.status, 400)
  assert.deepEqual(Object.keys((await res.json()).errors).sort(), ['category', 'name', 'price'])
})

test('POST limpa o corpo: sem chaves a mais, id do servidor, valores por omissão', async () => {
  const res = await fetch(`${base}/items`, {
    method: 'POST', headers: json,
    body: JSON.stringify({ name: '  Íman  ', price: 5, id: 1, foo: 1 }),
  })
  assert.equal(res.status, 201)
  const item = await res.json()
  assert.deepEqual(item, { name: 'Íman', price: 5, category: 'misc', tags: [], id: 11 })
  assert.equal(res.headers.get('location'), '/api/items/11')
  await fetch(`${base}/items/11`, { method: 'DELETE' }) // deixar os dados como estavam
})

test('PATCH {} não muda nada', async () => {
  const before = await (await fetch(`${base}/items/3`)).json()
  const res = await fetch(`${base}/items/3`, { method: 'PATCH', headers: json, body: '{}' })
  assert.equal(res.status, 200)
  assert.deepEqual(await res.json(), before)
})

test('404 em JSON: item, id mal formado, página a mais e rota', async () => {
  for (const path of ['/items/999', '/items/abc', '/items?page=50', '/nope']) {
    const res = await fetch(`${base}${path}`)
    assert.equal(res.status, 404, path)
    assert.ok((await res.json()).error, path)
  }
})

test('corpo com JSON partido → 400 { error }', async () => {
  const res = await fetch(`${base}/items`, { method: 'POST', headers: json, body: '{ oops' })
  assert.equal(res.status, 400)
  assert.deepEqual(await res.json(), { error: 'invalid JSON body' })
})
