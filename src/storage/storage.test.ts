import { describe, expect, it } from 'vitest'
import { addCard, createDeck } from '../deck/deck.ts'
import { testCard } from '../deck/testCards.ts'
import { BACKUP_KEY, loadDeck, saveDeck, STORAGE_KEY } from './storage.ts'

const NOW = '2026-12-17T12:00:00.000Z'

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial))
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  }
}

describe('storage', () => {
  it('starts empty with no warning when nothing is saved', () => {
    expect(loadDeck(memoryStorage())).toEqual({ deck: null, warning: null })
  })

  it('round-trips a saved deck', () => {
    const storage = memoryStorage()
    const deck = addCard(createDeck(NOW, 'Burn'), testCard({ id: 'bolt' }), NOW)
    expect(saveDeck(storage, deck)).toBe(true)
    expect(loadDeck(storage)).toEqual({ deck, warning: null })
  })

  it('backs up and reports data it cannot parse', () => {
    const storage = memoryStorage({ [STORAGE_KEY]: '{not json' })
    const result = loadDeck(storage)
    expect(result.deck).toBeNull()
    expect(result.warning).toMatch(/couldn’t be read/)
    expect(storage.data.get(BACKUP_KEY)).toBe('{not json')
  })

  it('backs up a deck with a card it cannot read', () => {
    const raw = JSON.stringify({ version: 1, deck: { name: 'Bad', cards: [{ id: 'x' }], updatedAt: NOW } })
    const storage = memoryStorage({ [STORAGE_KEY]: raw })
    expect(loadDeck(storage).deck).toBeNull()
    expect(storage.data.get(BACKUP_KEY)).toBe(raw)
  })

  it('drops fields the app no longer uses', () => {
    const raw = JSON.stringify({
      version: 1,
      deck: { id: 'old', coverCardId: null, name: 'Old', cards: [], updatedAt: NOW },
    })
    expect(loadDeck(memoryStorage({ [STORAGE_KEY]: raw })).deck).toEqual({
      name: 'Old',
      cards: [],
      updatedAt: NOW,
    })
  })

  it('fills in filter fields missing from cards saved before filtering', () => {
    const old = {
      id: 'bolt',
      name: 'Lightning Bolt',
      manaValue: 1,
      typeLine: 'Instant',
      imageUrl: 'bolt.jpg',
      maxCopies: 4,
      quantity: 2,
    }
    const raw = JSON.stringify({ version: 1, deck: { name: 'Old', cards: [old], updatedAt: NOW } })
    expect(loadDeck(memoryStorage({ [STORAGE_KEY]: raw })).deck?.cards).toEqual([
      { ...old, fullTypeLine: 'Instant', oracleText: '', colors: [], set: '' },
    ])
  })

  it('reports when the browser refuses to save', () => {
    const full = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
    }
    expect(saveDeck(full, createDeck(NOW))).toBe(false)
  })
})
