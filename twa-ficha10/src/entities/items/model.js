// items/model.js — a forma de um documento. As mesmas regras do schema.js (zod), com o vocabulário
// do Mongoose ([valor, 'mensagem'] dá uma mensagem própria). O zod diz o que um PEDIDO pode trazer;
// o modelo diz o que um DOCUMENTO pode ter — e é a última linha: o seed escreve sem passar pelo zod.
import mongoose from 'mongoose'
import { CATEGORIES } from './schema.js'

const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: [3, 'at least 3 characters'] },
  price: { type: Number, required: true, min: [0.01, 'must be > 0'] },
  category: { type: String, enum: { values: CATEGORIES, message: 'unknown category' }, default: 'misc' },
  tags: [String], // embutidas: só existem dentro do item
  // o fornecedor é uma referência: o item guarda só o _id; ref é o nome do modelo
  supplier: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier' },
}, { timestamps: true }) // createdAt e updatedAt, mantidos pelo Mongoose

export const Item = mongoose.model('Item', schema) // modelo 'Item' → coleção 'items'
