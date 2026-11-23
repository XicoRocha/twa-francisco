// router.js — só HTTP: lê o pedido, chama os dados, escolhe a resposta de sucesso.
// Sem ifs de validação (o validate(schema) corre antes do handler) e sem res.status(404)
// (o indexOf lança notFound(); o errorHandler responde).
import { Router } from 'express'
import { search } from '../../catalog.js'
import { notFound } from '../../errors.js'
import { validate } from '../../validate.js'
import { items, nextId, indexOf } from './data.js'
import { itemSchema, itemPatchSchema, listQuerySchema } from './schema.js'

const router = Router()

// GET /api/items — ?q= pelo search() do catalog.js; ?page=&limit= → { count, page, pages, results }
router.get('/', (req, res) => {
  // no Express 5 req.query é só de leitura: valida-se aqui, e o parse lança → errorHandler → 400
  const { q, page, limit = 20 } = listQuerySchema.parse(req.query)
  const list = q ? search(items, q) : items

  if (page === undefined && req.query.limit === undefined) return res.json(list) // sem paginação: o array

  const p = page ?? 1
  const pages = Math.max(1, Math.ceil(list.length / limit))
  if (p > pages) throw notFound(`page ${p} of ${pages}`)
  res.json({ count: list.length, page: p, pages, results: list.slice((p - 1) * limit, p * limit) })
})

// GET /api/items/:id — uma linha: o indexOf devolve o índice ou lança o 404
router.get('/:id', (req, res) => {
  res.json(items[indexOf(req.params.id)])
})

// POST /api/items — req.body já vem limpo; o id é sempre do servidor
router.post('/', validate(itemSchema), (req, res) => {
  const item = { ...req.body, id: nextId() }
  items.push(item)
  res.status(201).location(`/api/items/${item.id}`).json(item)
})

// PUT /api/items/:id — substitui tudo; o id vem do URL, nunca do corpo
router.put('/:id', validate(itemSchema), (req, res) => {
  const i = indexOf(req.params.id)
  items[i] = { ...req.body, id: items[i].id }
  res.json(items[i])
})

// PATCH /api/items/:id — só os campos enviados (já verificados); PATCH {} não muda nada
router.patch('/:id', validate(itemPatchSchema), (req, res) => {
  const i = indexOf(req.params.id)
  items[i] = { ...items[i], ...req.body, id: items[i].id }
  res.json(items[i])
})

// DELETE /api/items/:id — 204 sem corpo
router.delete('/:id', (req, res) => {
  items.splice(indexOf(req.params.id), 1)
  res.status(204).end()
})

export default router
