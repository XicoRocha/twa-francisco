// router.js — só HTTP, agora sobre o modelo: handlers async, um await em cada linha que toca nos dados.
// O validate(...) continua à frente das escritas; o orFail(notFound(...)) troca o null do "não encontrei"
// por um erro lançado, e o errorHandler responde 404. Nenhuma rota decide sobre ids mal formados:
// o CastError chega ao errorHandler, que responde 404.
import { Router } from 'express'
import { HttpError, notFound } from '../../errors.js'
import { validate } from '../../validate.js'
import { Item } from './model.js'
import { Supplier } from '../suppliers/model.js' // o import regista o modelo: o populate encontra-o pelo nome
import { itemSchema, itemPatchSchema, listQuerySchema } from './schema.js'

const router = Router()

// { returnDocument: 'after' } → o documento NOVO (sem isto, o findByIdAndUpdate devolve o antigo);
// { runValidators: true } → o modelo também valida as atualizações (sem isto, só o create valida)
const opts = { returnDocument: 'after', runValidators: true }

// bónus B: a "chave estrangeira" que o MongoDB não dá — recusar um fornecedor que não existe
async function checkSupplier(req, res, next) {
  const { supplier } = req.body
  if (supplier && !(await Supplier.exists({ _id: supplier }))) {
    throw new HttpError(400, 'invalid', { supplier: 'supplier not found' })
  }
  next()
}

// um texto do utilizador dentro de uma $regex: os caracteres especiais (. * ( …) passam a literais
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// GET /api/items — o filtro é um objeto que se constrói; procura, ordenação e paginação na base de dados
router.get('/', async (req, res) => {
  const { q, category, page, limit = 20 } = listQuerySchema.parse(req.query)

  const filter = {}
  // como o search() do catalog.js: cada palavra tem de aparecer no nome OU numa tag, sem distinguir maiúsculas
  const words = (q ?? '').split(/\s+/).filter(Boolean)
  if (words.length > 0) {
    filter.$and = words.map((w) => {
      const re = { $regex: escapeRegex(w), $options: 'i' }
      return { $or: [{ name: re }, { tags: re }] }
    })
  }
  if (category) filter.category = category

  const query = Item.find(filter).sort('name')
  if (page === undefined) return res.json(await query)

  const count = await Item.countDocuments(filter)
  const pages = Math.max(1, Math.ceil(count / limit))
  if (page > pages) throw notFound(`page ${page} of ${pages}`)
  const results = await query.skip((page - 1) * limit).limit(limit)
  res.json({ count, page, pages, results })
})

// GET /api/items/:id — o fornecedor resolvido com populate (o segundo argumento escolhe os campos)
router.get('/:id', async (req, res) => {
  const item = await Item.findById(req.params.id)
    .populate('supplier', 'name country')
    .orFail(notFound('item not found'))
  res.json(item)
})

// POST /api/items — o MongoDB dá o _id
router.post('/', validate(itemSchema), checkSupplier, async (req, res) => {
  const item = await Item.create(req.body)
  res.status(201).location(`/api/items/${item._id}`).json(item)
})

// PUT /api/items/:id — o item inteiro
router.put('/:id', validate(itemSchema), checkSupplier, async (req, res) => {
  const item = await Item.findByIdAndUpdate(req.params.id, req.body, opts)
    .orFail(notFound('item not found'))
  res.json(item)
})

// PATCH /api/items/:id — bónus A: só os campos enviados mudam; PATCH {} não muda nada
router.patch('/:id', validate(itemPatchSchema), checkSupplier, async (req, res) => {
  const item = await Item.findByIdAndUpdate(req.params.id, req.body, opts)
    .orFail(notFound('item not found'))
  res.json(item)
})

// DELETE /api/items/:id — 204, e da segunda vez 404
router.delete('/:id', async (req, res) => {
  await Item.findByIdAndDelete(req.params.id).orFail(notFound('item not found'))
  res.status(204).end()
})

export default router
