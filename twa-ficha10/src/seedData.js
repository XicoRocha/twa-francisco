// seedData.js — a ordem do seed: primeiro as entidades para onde as outras apontam.
// Usado pelo script src/seed.js e pelos testes (test/app.test.mjs).
import { seed as seedSuppliers } from './entities/suppliers/seed.js'
import { seed as seedItems } from './entities/items/seed.js'

// apaga e volta a inserir: correr duas vezes dá o mesmo resultado
export async function seedAll() {
  const suppliers = await seedSuppliers() // primeiro: os itens apontam para os fornecedores
  const items = await seedItems()
  return { suppliers, items }
}
