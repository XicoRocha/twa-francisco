// suppliers/seed.js — os fornecedores, únicos, tirados do items.json (onde estão embutidos em cada item).
// Corre primeiro: os itens apontam para os fornecedores.
import { Supplier } from './model.js'
import { readJson } from '../../readJson.js'

export async function seed() {
  const data = await readJson('items.json')
  const byName = new Map()
  for (const { supplier } of data) if (supplier) byName.set(supplier.name, supplier)

  await Supplier.deleteMany({})
  await Supplier.syncIndexes() // bónus C: o índice unique existe antes do primeiro POST
  const suppliers = await Supplier.insertMany([...byName.values()])
  return suppliers.length
}
