// items/seed.js — os itens, com o _id do fornecedor no lugar do objeto embutido.
// O id numérico do JSON é retirado: o MongoDB cria o seu _id. Os ObjectIds mudam a cada seed,
// por isso o JSON guarda o campo natural do outro lado (o nome do fornecedor) e troca-o aqui.
import { Item } from './model.js'
import { Supplier } from '../suppliers/model.js'
import { readJson } from '../../readJson.js'

export async function seed() {
  const data = await readJson('items.json')
  const suppliers = await Supplier.find()
  const idOf = new Map(suppliers.map((s) => [s.name, s._id]))

  await Item.deleteMany({})
  const docs = await Item.insertMany(
    data.map(({ id, supplier, ...item }) => ({ ...item, supplier: idOf.get(supplier?.name) })))
  return docs.length
}
