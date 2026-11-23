// errors.js — os erros num só sítio: as rotas LANÇAM, o errorHandler RESPONDE.
//   400 { errors: { campo: mensagem } }   — o pedido não passa no esquema (ZodError)
//   400 { error }                         — o corpo não é JSON válido
//   404 { error }                         — notFound(): item, página ou rota que não existe
//   500 { error: 'internal error' }       — tudo o resto; a stack fica no terminal, nunca no cliente
import { z, ZodError } from 'zod'

// um erro que sabe o seu estado HTTP
export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

// o atalho para o mais comum
export const notFound = (what = 'not found') => new HttpError(404, what)

// { name: ['msg1', 'msg2'] } → { name: 'msg1' }: uma mensagem por campo, o formato que o
// ItemForm já sabe mostrar. Um erro que não é de nenhum campo (o corpo é uma lista, por
// exemplo) vai em `body` — senão a resposta seria um 400 com errors: {} e nenhuma pista.
export const fieldErrors = (zodError) => {
  const { formErrors, fieldErrors: byField } = z.flattenError(zodError)
  const errors = Object.fromEntries(Object.entries(byField).map(([field, msgs]) => [field, msgs[0]]))
  if (formErrors.length > 0) errors.body = formErrors[0]
  return errors
}

// quatro argumentos: é assim que o Express o reconhece como tratador de erros
export function errorHandler(err, req, res, next) {
  if (err instanceof ZodError) return res.status(400).json({ errors: fieldErrors(err) })
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'invalid JSON body' }) // express.json()

  const status = err.status ?? 500
  if (status >= 500) console.error(err) // a stack fica no terminal do servidor
  res.status(status).json({ error: status >= 500 ? 'internal error' : err.message })
}
