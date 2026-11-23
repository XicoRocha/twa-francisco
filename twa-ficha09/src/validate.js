// validate.js — um middleware por esquema: validate(itemSchema) é uma função que devolve
// uma função (req, res, next). Ou deixa o ZodError seguir para o errorHandler (→ 400), ou
// troca req.body pela cópia limpa do esquema (sem espaços, com valores por omissão, sem
// chaves a mais) e passa ao handler.
export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body ?? {}) // sem Content-Type: application/json, req.body é undefined
  if (!result.success) return next(result.error)
  req.body = result.data
  next()
}
