// data.js — os dados da entidade: o array carregado uma vez ao arrancar e as procuras.
// Na Aula 10 este ficheiro dá lugar a um modelo Mongoose; o router.js muda pouco.
import { readFile } from 'node:fs/promises'
import { notFound } from '../../errors.js'

// o caminho é relativo a ESTE ficheiro, não à pasta onde se corre o node
export const items = JSON.parse(
  await readFile(new URL('../../../data/items.json', import.meta.url), 'utf8'))

export const nextId = () => Math.max(0, ...items.map((i) => i.id)) + 1

// o índice do item, ou lança um 404. O id chega do URL como string: '3' → 3; 'abc' → NaN → 404
export function indexOf(id) {
  const i = items.findIndex((item) => item.id === Number(id))
  if (i === -1) throw notFound(`item ${id} not found`)
  return i
}
