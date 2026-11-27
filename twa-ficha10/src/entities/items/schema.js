// schema.js — o que um PEDIDO pode trazer (zod), usado pelo validate() no POST, PUT e PATCH.
// O parse devolve uma cópia limpa: sem espaços no nome, com category e tags por omissão, sem chaves
// que não estão aqui (um `_id` ou um `foo` no corpo desaparecem).
import { z } from 'zod'

// as categorias da loja (as do data/items.json) mais 'misc', o valor por omissão — usadas também pelo model.js
export const CATEGORIES = ['vestuario', 'acessorios', 'colecionaveis', 'livros', 'misc']

// um ObjectId do MongoDB: 24 caracteres hexadecimais
export const objectId = z.string('must be text').regex(/^[0-9a-f]{24}$/i, 'invalid id')

// cada campo uma vez, SEM valores por omissão…
const fields = {
  name: z.string('must be text').trim().min(3, 'at least 3 characters'),
  price: z.number('must be a number').positive('must be > 0'),
  category: z.enum(CATEGORIES, 'unknown category'),
  tags: z.array(z.string('tags must be text'), 'must be a list of text'),
  supplier: objectId, // o cliente envia o _id do fornecedor, não o objeto
}

// …POST e PUT: o item inteiro, com os valores por omissão
export const itemSchema = z.object({
  ...fields,
  category: fields.category.default('misc'),
  tags: fields.tags.default([]),
  supplier: fields.supplier.optional(),
})

// …PATCH: todos opcionais, sem valores por omissão (no zod 4 o .partial() mantinha-os e um
// PATCH {} repunha category: 'misc' e tags: [])
export const itemPatchSchema = z.object(fields).partial()

// a query string chega como strings: z.coerce passa '2' a 2 (e 'abc' a NaN, que falha)
export const listQuerySchema = z.object({
  q: z.string('q must be a single text value').optional(), // ?q=a&q=b chega como array
  category: z.enum(CATEGORIES, 'unknown category').optional(),
  page: z.coerce.number('page must be a number').int('page must be an integer').min(1, 'page starts at 1').optional(),
  limit: z.coerce.number('limit must be a number').int('limit must be an integer').min(1, 'limit is at least 1').max(100, 'limit is at most 100').optional(),
})
