// suppliers/router.js — GET / e GET /:id, como os dos itens; mais o POST do bónus C.
import { Router } from 'express'
import { z } from 'zod'
import { notFound } from '../../errors.js'
import { validate } from '../../validate.js'
import { Supplier } from './model.js'
import { Item } from '../items/model.js'

const router = Router()

const supplierSchema = z.object({
  name: z.string('must be text').trim().min(2, 'at least 2 characters'),
  country: z.string('must be text').length(2, 'country must be a 2-letter code').optional(),
})

router.get('/', async (req, res) => {
  res.json(await Supplier.find().sort('name'))
})

// bónus D: o outro lado da relação — o fornecedor e os seus itens, sem o fornecedor guardar lista nenhuma
router.get('/:id', async (req, res) => {
  const supplier = await Supplier.findById(req.params.id).orFail(notFound('supplier not found'))
  const items = await Item.find({ supplier: supplier._id }).sort('name').select('name price category')
  res.json({ ...supplier.toJSON(), items })
})

// bónus C: um nome repetido → erro 11000 do índice unique → 409 no errorHandler
router.post('/', validate(supplierSchema), async (req, res) => {
  const supplier = await Supplier.create(req.body)
  res.status(201).location(`/api/suppliers/${supplier._id}`).json(supplier)
})

export default router
