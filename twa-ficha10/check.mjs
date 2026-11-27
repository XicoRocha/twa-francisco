// check.mjs — o das Fichas 08 e 09, adaptado aos _id do MongoDB. Silêncio = tudo bem.
// Correr o seed antes:  npm run seed  →  npm run dev  →  (noutro terminal) node check.mjs
//
// Diferenças face às Fichas 08–09:
//   - os ids deixam de ser números: o check vai buscar um _id à lista no início (first._id) e usa
//     '000000000000000000000000' (24 zeros: bem formado, não existe) onde usava 999;
//   - /items/abc continua a ser 404 — agora porque o CastError chega ao errorHandler.
// Como nas fichas anteriores, os dados são os da loja dos Bombeiros: pesquisa "miniatura" em vez de
// "puzzle" e categoria 'colecionaveis' em vez de 'game'.
import assert from 'node:assert/strict'

const BASE = process.env.BASE ?? 'http://localhost:3000/api'
const json = { 'Content-Type': 'application/json' }
const ZEROS = '000000000000000000000000'

let res = await fetch(`${BASE}/items`)
assert.equal(res.status, 200)
const all = await res.json()
assert.ok(all.length >= 8)
const [first] = all
assert.match(first._id, /^[0-9a-f]{24}$/)

res = await fetch(`${BASE}/items?q=miniatura`) // no enunciado: ?q=puzzle
assert.equal((await res.json()).length, 2)

res = await fetch(`${BASE}/items/${first._id}`)
assert.equal(res.status, 200)
assert.equal((await res.json()).name, first.name)

for (const id of [ZEROS, 'abc']) { // não existe · mal formado
  res = await fetch(`${BASE}/items/${id}`)
  assert.equal(res.status, 404, id)
  assert.ok((await res.json()).error, id)
}

res = await fetch(`${BASE}/items`, { method: 'POST', headers: json, body: JSON.stringify({ name: 'ab', price: -1 }) })
assert.equal(res.status, 400)
assert.deepEqual(Object.keys((await res.json()).errors).sort(), ['name', 'price'])

res = await fetch(`${BASE}/items`, {
  method: 'POST', headers: json,
  body: JSON.stringify({ name: 'Chess', price: 19.9, category: 'colecionaveis' }), // Ficha 08: 'game'
})
assert.equal(res.status, 201)
const created = await res.json()
assert.equal(created.name, 'Chess')
assert.match(created._id, /^[0-9a-f]{24}$/) // Fichas 08–09: created.id > 8
assert.ok(created.createdAt)

res = await fetch(`${BASE}/items/${created._id}`)
assert.equal((await res.json()).name, 'Chess')

res = await fetch(`${BASE}/items?q=chess`) // o item criado também entra na pesquisa
assert.equal((await res.json()).length, 1)

res = await fetch(`${BASE}/items?page=abc`)
assert.equal(res.status, 400)
assert.ok((await res.json()).errors.page)

// limpar: o check pode correr várias vezes seguidas
res = await fetch(`${BASE}/items/${created._id}`, { method: 'DELETE' })
assert.equal(res.status, 204)
assert.equal(await res.text(), '')

res = await fetch(`${BASE}/items/${created._id}`, { method: 'DELETE' }) // outra vez → 404
assert.equal(res.status, 404)

res = await fetch(`${BASE}/nada`) // o 404 do fim da fila é JSON, não HTML
assert.equal(res.status, 404)
assert.match(res.headers.get('content-type'), /application\/json/)

res = await fetch(`${BASE}/items`, { method: 'POST', headers: json, body: JSON.stringify({ name: 'Chess', price: 19.9, category: 'game' }) })
assert.equal(res.status, 400) // 'game' não é uma categoria da loja
assert.ok((await res.json()).errors.category)
