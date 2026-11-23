// schema.js — as regras do item, escritas UMA vez como dados (zod) e usadas pelo POST, PUT e PATCH.
// São as do ItemForm.vue (Ficha 05) mais os tipos e os valores por omissão. O parse devolve uma
// cópia limpa: sem espaços no nome, com category e tags por omissão, sem chaves que não estão aqui
// (um `id` ou um `foo` no corpo desaparecem).
import { z } from 'zod'

// as categorias da loja (as do data/items.json) mais 'misc', o valor por omissão
export const CATEGORIES = ['vestuario', 'acessorios', 'colecionaveis', 'livros', 'misc']

// cada campo uma vez, SEM valores por omissão…
const fields = {
  name: z.string('must be text').trim().min(3, 'at least 3 characters'),
  price: z.number('must be a number').positive('must be > 0'),
  category: z.enum(CATEGORIES, 'unknown category'),
  tags: z.array(z.string('tags must be text'), 'must be a list of text'),
  supplier: z.object({
    name: z.string('must be text'),
    country: z.string('must be text').length(2, 'country must be a 2-letter code'),
  }, 'must be an object { name, country }'),
}

// …POST e PUT: o item inteiro, com os valores por omissão
export const itemSchema = z.object({
  ...fields,
  category: fields.category.default('misc'),
  tags: fields.tags.default([]),
  supplier: fields.supplier.optional(),
})

// …PATCH: todos opcionais, mas o que vier é verificado.
// Não é itemSchema.partial(): no zod 4 os .default() continuam a aplicar-se dentro do partial,
// e um PATCH {} repunha category: 'misc' e tags: [] — mudava o item em vez de não mudar nada.
export const itemPatchSchema = z.object(fields).partial()

// a query string chega como strings: z.coerce passa '2' a 2 (e 'abc' a NaN, que falha)
export const listQuerySchema = z.object({
  q: z.string('q must be a single text value').optional(), // ?q=a&q=b chega como array
  page: z.coerce.number('page must be a number').int('page must be an integer').min(1, 'page starts at 1').optional(),
  limit: z.coerce.number('limit must be a number').int('limit must be an integer').min(1, 'limit is at least 1').max(100, 'limit is at most 100').optional(),
})
