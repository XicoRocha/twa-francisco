// errors.js — os erros num só sítio: as rotas LANÇAM, o errorHandler RESPONDE.
//   400 { errors: { campo: mensagem } }   — o pedido não passa no esquema zod, ou o documento no modelo Mongoose
//   400 { error }                         — o corpo não é JSON válido
//   404 { error }                         — notFound(): item, página ou rota que não existe; _id mal formado (CastError)
//   409 { error: 'duplicate' }            — bónus C: valor repetido num campo unique (erro 11000 do MongoDB)
//   500 { error: 'internal error' }       — tudo o resto; a stack fica no terminal, nunca no cliente
import mongoose from 'mongoose'
import { z, ZodError } from 'zod'

const { ValidationError, CastError } = mongoose.Error

// um erro que sabe o seu estado HTTP; com `errors`, responde no formato { errors: { campo: mensagem } }
export class HttpError extends Error {
  constructor(status, message, errors) {
    super(message)
    this.status = status
    this.errors = errors
  }
}

// o atalho para o mais comum
export const notFound = (what = 'not found') => new HttpError(404, what)

// ZodError → { name: 'at least 3 characters' }: uma mensagem por campo. Um erro que não é de
// nenhum campo (o corpo é uma lista, por exemplo) vai em `body`.
export const fieldErrors = (zodError) => {
  const { formErrors, fieldErrors: byField } = z.flattenError(zodError)
  const errors = Object.fromEntries(Object.entries(byField).map(([field, msgs]) => [field, msgs[0]]))
  if (formErrors.length > 0) errors.body = formErrors[0]
  return errors
}

// ValidationError do Mongoose → { price: 'must be > 0' }: o mesmo formato do zod
export const mongoErrors = (err) =>
  Object.fromEntries(Object.entries(err.errors).map(([field, e]) => [field, e.message]))

// quatro argumentos: é assim que o Express o reconhece como tratador de erros
export function errorHandler(err, req, res, next) {
  if (err instanceof ZodError) return res.status(400).json({ errors: fieldErrors(err) })
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'invalid JSON body' }) // express.json()

  // os dois erros novos do Mongoose — dados inválidos nunca podem dar 500
  if (err instanceof ValidationError) return res.status(400).json({ errors: mongoErrors(err) })
  if (err instanceof CastError && err.path === '_id') return res.status(404).json({ error: 'not found' }) // /api/items/abc
  if (err.code === 11000) return res.status(409).json({ error: 'duplicate' }) // bónus C

  const status = err.status ?? 500
  if (status >= 500) console.error(err) // a stack fica no terminal do servidor
  if (err.errors && status === 400) return res.status(400).json({ errors: err.errors })
  res.status(status).json({ error: status >= 500 ? 'internal error' : err.message })
}
