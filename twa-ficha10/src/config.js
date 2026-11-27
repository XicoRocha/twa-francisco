// config.js — tudo o que muda de máquina para máquina, num só sítio, com valores por omissão.
// O process.env só tem strings (ou undefined): a porta tem de passar a número.
// Os valores vêm do .env, que o próprio Node lê (--env-file-if-exists no package.json).
export const config = {
  port: Number(process.env.PORT) || 3000,
  mongoUri: process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/twa-ficha10', // 127.0.0.1, não localhost (IPv6)
  env: process.env.NODE_ENV ?? 'development',
}
