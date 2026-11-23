// server.js — a porta, e nada mais. A aplicação está em app.js, que não chama listen:
// assim os testes (test/app.test.mjs) podem importá-la e abri-la numa porta livre.
import { app } from './app.js'
import { config } from './config.js'

app.listen(config.port, () => console.log(`http://localhost:${config.port} (${config.env})`))
