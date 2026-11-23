# TWA · Ficha 09 — Estrutura, validação e erros

A API REST da Ficha 08 (o catálogo da loja dos Bombeiros Voluntários de Valadares) com a mesma interface e outro código por baixo:
- a porta separada da aplicação;
- a configuração vinda do `.env`;
- uma pasta por entidade;
- as regras do item num esquema zod;
- os erros tratados num só sítio.

O `check.mjs` da Ficha 08 continua em silêncio.

## Como correr (Node ≥ 22.9)

```bash
cd twa-ficha09
npm install
cp .env.example .env     # no PowerShell: copy .env.example .env  (opcional — ver nota)
npm run dev              # → http://localhost:3000 (development), ou a porta do .env
node check.mjs           # noutro terminal; com outra porta: BASE=http://localhost:3001/api node check.mjs
npm test                 # bónus C: os testes, sem segundo terminal
```

Nota: sem `.env`, o servidor arranca na porta 3000 (`--env-file-if-exists`). No Node 24 isso funciona com o `npm run dev`. No Node 22, o `--watch` junto com o `--env-file-if-exists` rebenta se o `.env` não existir (o `npm start`, sem `--watch`, funciona). Por isso o primeiro passo é copiar o `.env.example`.

## Estrutura

```
twa-ficha09/
├── .env.example          vai para o git (PORT=3000) · o .env não vai (está no .gitignore da raiz)
├── package.json          "dev": "node --env-file-if-exists=.env --watch src/server.js"
├── data/items.json
├── check.mjs             o da Ficha 08
├── test/app.test.mjs     bónus C
└── src/
    ├── server.js         app.listen(config.port) — e nada mais
    ├── app.js            logger · express.json() · /api/health · /api/items · 404 · errorHandler (exporta app, sem listen)
    ├── config.js         process.env → { port, mongoUri, env }
    ├── errors.js         HttpError · notFound · fieldErrors · errorHandler
    ├── validate.js       validate(schema)
    ├── catalog.js        o da Ficha 02, sem alterações
    └── entities/items/
        ├── data.js       o array · nextId · indexOf (devolve o índice ou lança notFound)
        ├── schema.js     itemSchema · itemPatchSchema · listQuerySchema
        └── router.js     só HTTP: sem ifs de validação, sem res.status(404)
```

## Respostas da API

| Situação | Resposta |
|---|---|
| corpo que não passa no esquema, query inválida (`?page=abc`, `?q=a&q=b`) | `400 { errors: { campo: mensagem } }` |
| corpo com JSON partido | `400 { error: 'invalid JSON body' }` |
| item que não existe (`/999`, `/abc`), página a mais (`?page=50`), rota que não existe | `404 { error }` |
| erro inesperado | `500 { error: 'internal error' }` — a stack só no terminal do servidor |

## O que está feito

- **Parte 1:** `config.js`, `server.js` separado do `app.js`, `.env` lido pelo Node e `.env.example` no repositório, e a entidade em `src/entities/items/`. Verificado: com `PORT=3001` no `.env` arranca em `http://localhost:3001 (development)`, sem `.env` arranca na 3000, e o `git status` não mostra o `.env`.
- **Parte 2:** esquema zod e `validate(schema)` no POST, PUT e PATCH; a query validada no handler com `z.coerce`. Testei todos os `curl` do enunciado:
  - `{"name":" ab","price":"free","category":"toy","id":1,"foo":1}` → 400 com `name`, `price` e `category`;
  - `{"name":"Chess","price":5,"id":1,"foo":1}` → 201 sem `foo`, com o id do servidor, `category: "misc"` e `tags: []`;
  - `PATCH {}` → 200 sem mudar nada;
  - `PATCH {"price":"x"}` → 400;
  - `?page=abc` → 400 com `errors.page`.
- **Parte 3:** `errors.js` com `HttpError`, `notFound()` e um error handler de quatro argumentos. As rotas lançam (o detalhe é uma linha) e o 404 de rota entra pela mesma porta. A rota `/api/boom` respondeu 500 com `{ "error": "internal error" }` e a stack só no terminal; depois apaguei-a.
- **Parte 4:** é no `server/` do repositório do grupo, sem entrega no Moodle; não está nesta pasta.

### Diferenças face ao enunciado (por causa dos meus dados)

- **Categorias:** o enum é o das categorias da loja: `vestuario`, `acessorios`, `colecionaveis`, `livros` e `misc` (por omissão), não `book`/`game`/`tool`/`misc`. Por isso, no `check.mjs`, o POST manda `colecionaveis` em vez de `game`; acrescentei no fim uma verificação de que `game` agora dá 400. A pesquisa já era `miniatura` em vez de `puzzle` desde a Ficha 08.
- **Fornecedor:** o objeto opcional chama-se `supplier` (como no `items.json`), não `author`.

### Mais do que o enunciado pede

- **`itemPatchSchema`:** não é `itemSchema.partial()`. No zod 4 os `.default()` continuam a aplicar-se dentro do `partial()`, e um `PATCH {}` repunha `category: 'misc'` e `tags: []`. Os campos estão escritos uma vez sem valores por omissão; o `itemSchema` acrescenta-os e o `itemPatchSchema` é o `partial()` dos campos.
- **`validate`:** passa o `ZodError` ao `next()` em vez de responder ele próprio, por isso o formato do 400 também só está no `errors.js`.
- **`fieldErrors`:** um erro que não é de nenhum campo (o corpo é uma lista, `[1]`) vai em `errors.body`; senão a resposta era 400 com `errors: {}`.

### Bónus

- **C.** `test/app.test.mjs` com `node:test`: importa a `app`, abre-a com `listen(0)` numa porta livre e testa seis casos (lista, 400 com três campos, corpo limpo + `Location`, `PATCH {}`, quatro 404, JSON partido). Corre com `npm test`.
- **A, B e D:** não feitos.

## Perguntas de reflexão

1. O browser não é o único cliente: um `curl` ou um pedido feito à mão saltam o formulário. Os ifs só verificavam o nome e o preço; o esquema também verifica os tipos (`price: "5"` é recusado), põe valores por omissão e devolve uma cópia limpa: o `id: 1` e o `foo` desaparecem, e o cliente não consegue escolher o id nem meter campos estranhos.
2. A rota decide "isto não existe" e lança; o error handler decide como se responde. Com 4 entidades, o formato e o estado de cada erro ficam num só sítio. No M2 basta um `if (err.name === 'CastError')` no error handler para um id mal formado dar 404 (ou 400) em todas as entidades de uma vez.
3. Muda a porta, o `MONGODB_URI` e, mais tarde, segredos (passwords, chaves). O `.env.example` diz que variáveis são precisas e vai para o repositório; o `.env` tem os valores de cada máquina e fica fora. Ao contrário, os segredos ficavam públicos, cada `git pull` trocava os valores de um colega pelos de outro, e sem o exemplo ninguém sabia o que configurar.
4. Os três têm uma rota, um handler que devolve JSON e um estado (201/400). O Express não traz validação (zod + middleware) e corre em Node; o Fastify valida e serializa com um esquema JSON na própria rota e já responde 400; o Hono usa os `Request`/`Response` da Web, valida com `zValidator` e corre em Node, Bun, Deno ou Workers. Para um worker da Cloudflare escolhia o Hono: o Express depende do módulo `http` do Node, que lá não existe.

## Uso de IA

Fiz esta ficha em casa com a ajuda do Claude (Anthropic), que gerou uma primeira versão do código e deste README. Revi e testei tudo, e percebi o código antes de o submeter.
