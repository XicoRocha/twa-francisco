// db.js — o único sítio que conhece o URI do MongoDB.
// serverSelectionTimeoutMS: 3000 faz o erro aparecer em 3 s quando o mongod está parado (por omissão são 30).
import mongoose from 'mongoose'
import { config } from './config.js'

export const connectDb = (uri = config.mongoUri) =>
  mongoose.connect(uri, { serverSelectionTimeoutMS: 3000 })
