# TWA · Ficha 10 — MongoDB com Mongoose

A API da Ficha 09 (o catálogo da loja dos Bombeiros Voluntários de Valadares) com os mesmos caminhos, estados e JSON de erro, mas com os dados no MongoDB: o que se cria fica guardado depois de reiniciar o servidor. O que muda para quem a usa é o identificador: deixa de ser um número (`/api/items/7`) e passa a ser o `_id` do MongoDB (`/api/items/6927a41be8c1f20b7d3e59c1`).

## Como correr (Node ≥ 22.9, MongoDB a correr)

```bash
mongosh --eval "db.version()"   # imprime 8.x — senão: Serviços do Windows → MongoDB → Iniciar
cd twa-ficha10
npm install
cp .env.example .env            # no PowerShell: copy .env.example .env
npm run seed                    # suppliers: 7 · items: 10 (pode correr as vezes que quiseres)
npm run dev                     # MongoDB: twa-ficha10 · http://localhost:3000 (development)
node check.mjs                  # noutro terminal, depois do seed; silêncio = tudo bem
npm test                        # usa uma base à parte (twa-ficha10-test) e apaga-a no fim
```

## Estrutura

```
src/
├── server.js        await connectDb() → app.listen()
├── db.js            o único sítio que conhece o URI (lido do .env por config.js)
├── app.js           … /api/items · /api/suppliers · 404 · errorHandler
├── errors.js        + ValidationError → 400 { errors } · CastError no _id → 404 · 11000 → 409
├── seed.js          o script: liga, seedAll(), desliga
├── seedData.js      a ordem: fornecedores primeiro, depois itens
├── readJson.js      lê um ficheiro de data/
└── entities/
    ├── items/       model.js (Mongoose) · schema.js (zod) · router.js · seed.js
    └── suppliers/   model.js · router.js · seed.js
```

O `data.js` e o `catalog.js` saíram: a procura, a ordenação e a paginação são feitas pela base de dados.

## O que está feito

- **Parte 0:** `mongoose` instalado; `.env.example` com `MONGODB_URI=mongodb://127.0.0.1:27017/twa-ficha10` (127.0.0.1 e não localhost).
- **Parte 1:** `db.js` com `serverSelectionTimeoutMS: 3000`; o `server.js` liga antes de abrir a porta. O `model.js` tem tipos, `required`, `minlength`, `min`, `enum`, `default` e `timestamps`. `npm run seed` duas vezes dá sempre 7 fornecedores e 10 itens (`deleteMany` antes do `insertMany`). Com `"price": "free"` no `items.json`, o seed falha com um `ValidationError` do modelo.
- **Parte 2:** o `router.js` sobre o modelo: handlers `async`, `orFail(notFound(…))` no detalhe, PUT e DELETE, `findByIdAndUpdate` com `returnDocument: 'after'` e `runValidators: true`, `?category=` no `listQuerySchema`. Um item criado continua lá depois de reiniciar o servidor.
- **Parte 3:** dois ramos novos no error handler. `/api/items/abc` dá 404 em vez de 500, e nenhuma rota sabe disso. Experiência no PUT: sem o `validate(itemSchema)`, o `{"name":"Chess","price":-5}` dá 400 `{ "errors": { "price": "must be > 0" } }` vindo do modelo; sem o `runValidators: true`, dá 200 e fica um preço negativo na base de dados. Repus as duas coisas e corri o seed. O `check.mjs` usa `first._id`, `'000000000000000000000000'` e `/items/abc`.
- **Parte 4:** a relação, com o **fornecedor** no lugar do autor (ver abaixo): `suppliers/model.js` + `router.js`, `supplier: { type: ObjectId, ref: 'Supplier' }` no item, `objectId` no zod, o seed por ordem e `populate('supplier', 'name country')` no detalhe. A lista mostra só o `_id` do fornecedor.
- **Parte 5:** é no `server/` do repositório do grupo, sem entrega no Moodle; não está nesta pasta.

### Diferenças face ao enunciado (por causa dos meus dados)

- **Fornecedor em vez de autor:** no meu `items.json` o objeto embutido chama-se `supplier` (`{ name, country }`), não `author`; a entidade é `Supplier` e a rota `/api/suppliers`.
- **Categorias:** são as da loja (`vestuario`, `acessorios`, `colecionaveis`, `livros`, `misc`), como na Ficha 09. Os `curl` do enunciado com `?q=java` e `?category=book` ficam `?q=miniatura` e `?category=livros`.
- **Pesquisa:** como o `search()` das fichas anteriores, cada palavra tem de aparecer no nome **ou numa tag** (o enunciado procura só no nome). O texto é escapado antes de entrar na `$regex`: com `?q=(` a regex ficaria inválida e dava 500.

### Bónus

- **A.** `PATCH /:id` com `validate(itemPatchSchema)` e o mesmo `findByIdAndUpdate`; `PATCH {}` não muda nada.
- **B.** Um middleware `checkSupplier` antes do POST, PUT e PATCH: um `supplier` que não existe dá `400 { "errors": { "supplier": "supplier not found" } }`.
- **C.** `unique: true` no nome do fornecedor e `POST /api/suppliers`: um nome repetido dá o erro 11000 → `409 { "error": "duplicate" }`. O seed chama `syncIndexes()` para o índice existir logo.
- **D.** `GET /api/suppliers/:id` devolve o fornecedor e os seus itens (`Item.find({ supplier: id })`), sem o fornecedor guardar lista nenhuma.
- **Testes:** os da Ficha 09 passaram para o MongoDB (base `twa-ficha10-test`, semeada antes e apagada no fim), com os bónus B, C e D: `npm test` → 9 testes.

## Perguntas de reflexão

1. O zod só vê os pedidos que passam pelo `validate`. O seed escreve diretamente na base de dados: o `"price": "free"` no `items.json` só foi apanhado pelo modelo. Sem o `validate` e sem o `runValidators`, o PUT gravou `price: -5` com resposta 200: o `findByIdAndUpdate` não valida por omissão.
2. O fornecedor existe por si (vários itens partilham o mesmo, tem país, pode mudar), por isso é uma entidade com `ref`: muda-se num sítio. As tags só existem dentro do item e não têm mais dados, por isso ficam embutidas. No projeto: [a completar — a minha entidade, a do colega e o lado do `ref`].
3. No Vue os ids passam a strings: `:to="`/items/${item._id}`"`, `:key="item._id"`, `get(id)` sem `Number(...)` e `===` contra o `route.params.id`. O 404 de `/api/items/abc` é decidido no error handler (o `CastError` no `_id`): está num sítio só e vale para todas as entidades.
4. O PostgreSQL recusava o fornecedor que não existe (chave estrangeira) e o `nmae: 42` (coluna e tipo). O MongoDB deu um esquema flexível, documentos com listas embutidas (as tags) e JSON tal como a API o devolve. Para o projeto escolhia o MongoDB, que é o pedido no M2, com o Mongoose a pôr as regras que a base de dados não põe.

## Uso de IA

Fiz esta ficha em casa com a ajuda do Claude (Anthropic), que gerou uma primeira versão do código e deste README. Revi e testei tudo, e percebi o código antes de o submeter.
