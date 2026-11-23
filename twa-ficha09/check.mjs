// check.mjs — o cliente da API é o fetch de sempre. Silêncio = tudo bem.
// Correr com o servidor a trabalhar noutro terminal: npm run dev  →  node check.mjs
//
// É o check.mjs da Ficha 08, que tem de continuar em silêncio depois da reestruturação.
// Diferenças face ao do enunciado, todas por causa dos meus dados (a loja dos Bombeiros):
//   - pesquisa "miniatura" (2 itens) em vez de "puzzle";
//   - na Ficha 09 a categoria passa a ser um enum com as categorias da loja: o POST manda
//     'colecionaveis' em vez de 'game', que agora seria recusado (e é verificado no fim).
import assert from 'node:assert/strict'

const BASE = process.env.BASE ?? 'http://localhost:3000/api'
const json = { 'Content-Type': 'application/json' }

let res = await fetch(`${BASE}/items`)
assert.equal(res.status, 200)
const all = await res.json()
assert.ok(all.length >= 8)

res = await fetch(`${BASE}/items?q=miniatura`) // no enunciado: ?q=puzzle
assert.equal((await res.json()).length, 2)

res = await fetch(`${BASE}/items/999`)
assert.equal(res.status, 404)
assert.ok((await res.json()).error)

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
assert.ok(created.id > 8)

res = await fetch(`${BASE}/items/${created.id}`)
assert.equal((await res.json()).name, 'Chess')

res = await fetch(`${BASE}/items?q=chess`) // o item criado também entra na pesquisa
assert.equal((await res.json()).length, 1)

// ---------------------------------------------------------------- além do enunciado
// limpar: o check pode correr várias vezes seguidas sem reiniciar o servidor
res = await fetch(`${BASE}/items/${created.id}`, { method: 'DELETE' })
assert.equal(res.status, 204)
assert.equal(await res.text(), '') // 204 não tem corpo

res = await fetch(`${BASE}/items/${created.id}`)
assert.equal(res.status, 404)

res = await fetch(`${BASE}/nada`) // o 404 do fim da fila é JSON, não HTML
assert.equal(res.status, 404)
assert.match(res.headers.get('content-type'), /application\/json/)

res = await fetch(`${BASE}/items`, { method: 'POST', headers: json, body: JSON.stringify({ name: 'Chess', price: 19.9, category: 'game' }) })
assert.equal(res.status, 400) // 'game' não é uma categoria da loja
assert.ok((await res.json()).errors.category)
