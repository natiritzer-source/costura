// Calls to the server's /api/wishes.
import { collectionApi, toInput } from '../../lib/api.ts'
import type { Wish, WishInput } from './types.ts'

const wishes = collectionApi<Wish, WishInput>('/api/wishes')
export const listWishes = wishes.list
export const createWish = wishes.create
export const updateWish = wishes.update
export const deleteWish = wishes.remove

// Bought or not, keeping the rest.
export const setBought = (w: Wish, bought: boolean) =>
  updateWish(w.id, { ...toInput(w), bought })
