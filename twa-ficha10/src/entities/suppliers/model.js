// suppliers/model.js — o fornecedor passa a ser uma entidade com vida própria (no items.json
// estava embutido em cada item: "supplier": { "name": …, "country": … }).
import mongoose from 'mongoose'

const schema = new mongoose.Schema({
  // bónus C: unique cria um índice único no MongoDB; um nome repetido lança o erro 11000 → 409
  name: { type: String, required: true, trim: true, unique: true },
  country: { type: String, minlength: [2, 'country must be a 2-letter code'], maxlength: [2, 'country must be a 2-letter code'] },
}, { timestamps: true })

export const Supplier = mongoose.model('Supplier', schema) // modelo 'Supplier' → coleção 'suppliers'
