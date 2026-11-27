// seed.js — um script, não uma rota: liga, apaga, insere, desliga. `npm run seed`.
// Escreve na base de dados sem passar pelo zod: quem diz que não é o modelo
// (um "price": "free" no items.json → ValidationError).
import mongoose from 'mongoose'
import { connectDb } from './db.js'
import { seedAll } from './seedData.js'

await connectDb()
const { suppliers, items } = await seedAll()
console.log(`suppliers: ${suppliers} · items: ${items}`)
await mongoose.disconnect()
