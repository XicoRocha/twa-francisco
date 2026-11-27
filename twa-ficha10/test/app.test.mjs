// test/app.test.mjs — `npm test` (node --test). Precisa do MongoDB a correr.
// Usa uma base de dados à parte (twa-ficha10-test, ou TEST_MONGODB_URI), semeada antes dos testes,
// para não mexer nos dados do `npm run dev`. A app abre numa porta livre (listen(0)).
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import mongoose from 'mongoose'
import { app } from '../src/app.js'
import { connectDb } from '../src/db.js'
import { seedAll } from '../src/seedData.js'

const TEST_URI = process.env.TEST_MONGODB_URI ?? 'mongodb://127.0.0.1:27017/twa-ficha10-test'
const json = { 'Content-Type': 'application/json' }
let server
let base

before(async () => {
  await connectDb(TEST_URI)
  await seedAll()
  server = app.listen(0)
  await new Promise((resolve) => server.once('listening', resolve))
  base = `http://localhost:${server.address().port}/api`
})

after(async () => {
  server.close()
  await mongoose.connection.dropDatabase()
  await mongoose.disconnect()
})

const get = async (path) => (await fetch(`${base}${path}`)).json()

test('o seed: 10 itens e 7 fornecedores', async () => {
  assert.equal((await get('/items')).length, 10)
  assert.equal((await get('/suppliers')).length, 7)
})

test('POST com dados maus → 400 com uma mensagem por campo', async () => {
  const res = await fetch(`${base}/items`, {
    method: 'POST', headers: json,
    body: JSON.stringify({ name: ' ab', price: 'free', category: 'toy', _id: 1, foo: 1 }),
  })
  assert.equal(res.status, 400)
  assert.deepEqual(Object.keys((await res.json()).errors).sort(), ['category', 'name', 'price'])
})

test('POST limpa o corpo e o MongoDB dá o _id', async () => {
  const res = await fetch(`${base}/items`, { method: 'POST', headers: json, body: JSON.stringify({ name: '  Íman  ', price: 5, foo: 1 }) })
  assert.equal(res.status, 201)
  const item = await res.json()
  assert.equal(item.name, 'Íman')
  assert.equal(item.category, 'misc')
  assert.equal(item.foo, undefined)
  assert.match(item._id, /^[0-9a-f]{24}$/)
  assert.equal(res.headers.get('location'), `/api/items/${item._id}`)
})

test('detalhe com populate; lista só com o _id do fornecedor', async () => {
  const [first] = (await get('/items')).filter((i) => i.supplier)
  assert.equal(typeof first.supplier, 'string')
  const item = await get(`/items/${first._id}`)
  assert.deepEqual(Object.keys(item.supplier).sort(), ['_id', 'country', 'name'])
})

test('PUT devolve o documento novo; PATCH {} não muda nada', async () => {
  const [first] = await get('/items')
  let res = await fetch(`${base}/items/${first._id}`, { method: 'PUT', headers: json, body: JSON.stringify({ name: 'Novo nome', price: 35 }) })
  assert.equal((await res.json()).name, 'Novo nome')
  const before = await get(`/items/${first._id}`)
  res = await fetch(`${base}/items/${first._id}`, { method: 'PATCH', headers: json, body: '{}' })
  const after = await res.json()
  assert.equal(after.name, before.name)
  assert.equal(after.category, before.category)
})

test('404 em JSON: _id que não existe, _id mal formado, página a mais, rota', async () => {
  for (const path of ['/items/000000000000000000000000', '/items/abc', '/items?page=50', '/suppliers/abc', '/nope']) {
    const res = await fetch(`${base}${path}`)
    assert.equal(res.status, 404, path)
    assert.ok((await res.json()).error, path)
  }
})

test('bónus B: fornecedor que não existe → 400', async () => {
  const res = await fetch(`${base}/items`, { method: 'POST', headers: json, body: JSON.stringify({ name: 'Chess', price: 5, supplier: '000000000000000000000000' }) })
  assert.equal(res.status, 400)
  assert.deepEqual(await res.json(), { errors: { supplier: 'supplier not found' } })
})

test('bónus C: fornecedor repetido → 409', async () => {
  const [s] = await get('/suppliers')
  const res = await fetch(`${base}/suppliers`, { method: 'POST', headers: json, body: JSON.stringify({ name: s.name }) })
  assert.equal(res.status, 409)
})

test('bónus D: o fornecedor com os seus itens', async () => {
  const [s] = await get('/suppliers')
  const supplier = await get(`/suppliers/${s._id}`)
  assert.ok(Array.isArray(supplier.items) && supplier.items.length >= 1)
})
