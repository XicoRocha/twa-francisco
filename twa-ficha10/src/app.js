// app.js — a aplicação: a fila de middlewares e um app.use por entidade.
// Exporta a app e NÃO chama listen (isso é o server.js): os testes importam-na daqui.
// A ordem dos app.use é a ordem em que a fila corre.
import express from 'express'
import { errorHandler, notFound } from './errors.js'
import itemsRouter from './entities/items/router.js'
import suppliersRouter from './entities/suppliers/router.js'

export const app = express()

// 1.º — logger: uma linha por pedido, escrita quando a resposta sai (com o estado e o tempo)
app.use((req, res, next) => {
  const start = performance.now()
  res.on('finish', () => {
    console.log(req.method, req.originalUrl, res.statusCode, `${Math.round(performance.now() - start)}ms`)
  })
  next()
})

// 2.º — corpos JSON para req.body (antes das rotas)
app.use(express.json())

// 3.º — as rotas: uma linha por entidade
app.get('/api/health', (req, res) => {
  res.json({ ok: true, time: new Date() })
})

app.use('/api/items', itemsRouter)
app.use('/api/suppliers', suppliersRouter)

// 4.º — o que nenhuma rota respondeu entra pela mesma porta que os outros erros
app.use((req, res, next) => next(notFound(`no route for ${req.method} ${req.originalUrl}`)))

// último — o tratador de erros (quatro argumentos)
app.use(errorHandler)
