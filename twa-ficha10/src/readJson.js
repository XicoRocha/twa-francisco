// readJson.js — lê um ficheiro de data/ (os dados iniciais). Usado pelos seeds de cada entidade.
import { readFile } from 'node:fs/promises'

export const readJson = async (file) =>
  JSON.parse(await readFile(new URL(`../data/${file}`, import.meta.url), 'utf8'))
