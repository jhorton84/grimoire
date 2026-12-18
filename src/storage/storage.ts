import type { Deck, DeckCard } from '../deck/deck.ts'

// Every site on jhorton84.github.io shares one localStorage, so keys carry the app's name.
export const STORAGE_KEY = 'grimoire:deck'
export const BACKUP_KEY = 'grimoire:deck-backup'
const VERSION = 1

type KeyValueStore = Pick<Storage, 'getItem' | 'setItem'>

interface StoredDeck {
  version: typeof VERSION
  deck: Deck
}

export interface LoadResult {
  deck: Deck | null
  warning: string | null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isFace(value: unknown): boolean {
  return isRecord(value) && typeof value.name === 'string' && typeof value.imageUrl === 'string'
}

function isDeckCard(value: unknown): value is DeckCard {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.manaValue === 'number' &&
    typeof value.typeLine === 'string' &&
    typeof value.imageUrl === 'string' &&
    (value.back === undefined || isFace(value.back)) &&
    (value.maxCopies === null || typeof value.maxCopies === 'number') &&
    typeof value.quantity === 'number' &&
    value.quantity > 0
  )
}

/**
 * Cards saved before the deck could be filtered lack the fields filtering reads. They get
 * neutral values: they still match name and type filters, and re-adding them fills in the rest.
 */
function withFilterFields(card: DeckCard): DeckCard {
  const saved: Partial<DeckCard> = card
  return {
    ...card,
    fullTypeLine: typeof saved.fullTypeLine === 'string' ? saved.fullTypeLine : card.typeLine,
    oracleText: typeof saved.oracleText === 'string' ? saved.oracleText : '',
    colors: Array.isArray(saved.colors) ? saved.colors.filter((c) => typeof c === 'string') : [],
    set: typeof saved.set === 'string' ? saved.set : '',
  }
}

function isDeck(value: unknown): value is Deck {
  return (
    isRecord(value) &&
    typeof value.name === 'string' &&
    typeof value.updatedAt === 'string' &&
    Array.isArray(value.cards) &&
    value.cards.every(isDeckCard)
  )
}

/** Returns the browser's storage, or null if the browser blocks it. */
export function browserStorage(): KeyValueStore | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

/**
 * Reads the saved deck. Never throws: unreadable data is copied to a backup key and reported,
 * so a bad save can't stop the app from opening or be silently lost.
 */
export function loadDeck(storage: KeyValueStore): LoadResult {
  let raw: string | null
  try {
    raw = storage.getItem(STORAGE_KEY)
  } catch {
    return { deck: null, warning: 'This browser is blocking storage, so your deck won’t be saved.' }
  }
  if (raw === null) return { deck: null, warning: null }

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    parsed = null
  }

  if (isRecord(parsed) && parsed.version === VERSION && isDeck(parsed.deck)) {
    const { name, cards, updatedAt } = parsed.deck
    return { deck: { name, cards: cards.map(withFilterFields), updatedAt }, warning: null }
  }

  try {
    storage.setItem(BACKUP_KEY, raw)
  } catch {
    // Nothing more we can do; the warning still tells the user.
  }
  return { deck: null, warning: 'Your saved deck couldn’t be read, so you’re starting fresh.' }
}

/** Saves the deck, returning false if the browser refuses (full or blocked storage). */
export function saveDeck(storage: KeyValueStore, deck: Deck): boolean {
  const stored: StoredDeck = { version: VERSION, deck }
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(stored))
    return true
  } catch {
    return false
  }
}
