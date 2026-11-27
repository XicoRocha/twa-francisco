// server.js — primeiro a base de dados, depois a porta.
// Se o MongoDB não estiver a correr, o connectDb() rejeita ao fim de 3 s e o servidor não chega a abrir a porta.
import mongoose from 'mongoose'
import { app } from './app.js'
import { config } from './config.js'
import { connectDb } from './db.js'

await connectDb()
console.log('MongoDB:', mongoose.connection.name)
app.listen(config.port, () => console.log(`http://localhost:${config.port} (${config.env})`))
