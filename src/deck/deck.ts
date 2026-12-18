import type { Card } from '../scryfall/card.ts'

export const MIN_DECK_SIZE = 60

export interface DeckCard extends Card {
  quantity: number
}

/** The one deck being built. It's saved in the browser after every change. */
export interface Deck {
  name: string
  cards: DeckCard[]
  /** ISO timestamp of the last change. */
  updatedAt: string
}

export const DEFAULT_DECK_NAME = 'Untitled deck'

export function createDeck(now: string, name = DEFAULT_DECK_NAME): Deck {
  return { name, cards: [], updatedAt: now }
}

export function isLand(card: Pick<Card, 'typeLine'>): boolean {
  return /\bLand\b/.test(card.typeLine)
}

export function copiesOf(deck: Deck, cardId: string): number {
  return deck.cards.find((card) => card.id === cardId)?.quantity ?? 0
}

export function canAddCard(deck: Deck, card: Card): boolean {
  return card.maxCopies === null || copiesOf(deck, card.id) < card.maxCopies
}

export function cardCount(deck: Deck): number {
  return deck.cards.reduce((total, card) => total + card.quantity, 0)
}

/** What most 60-card decks run, from the 2018 tips: about 20 to 25 lands. */
export const SUGGESTED_LANDS = { min: 20, max: 25 }

export function landCount(deck: Deck): number {
  return deck.cards.reduce((total, card) => total + (isLand(card) ? card.quantity : 0), 0)
}

/** Adds one copy, unless the deck already has as many as the card allows. */
export function addCard(deck: Deck, card: Card, now: string): Deck {
  if (!canAddCard(deck, card)) return deck

  const existing = deck.cards.some((entry) => entry.id === card.id)
  const cards = existing
    ? deck.cards.map((entry) =>
        entry.id === card.id ? { ...entry, quantity: entry.quantity + 1 } : entry,
      )
    : [...deck.cards, { ...card, quantity: 1 }]

  return { ...deck, cards, updatedAt: now }
}

/** Removes one copy, and the card itself when the last copy goes. */
export function removeCard(deck: Deck, cardId: string, now: string): Deck {
  const entry = deck.cards.find((card) => card.id === cardId)
  if (!entry) return deck
  if (entry.quantity <= 1) return removeAllCopies(deck, cardId, now)

  const cards = deck.cards.map((card) =>
    card.id === cardId ? { ...card, quantity: card.quantity - 1 } : card,
  )
  return { ...deck, cards, updatedAt: now }
}

export function removeAllCopies(deck: Deck, cardId: string, now: string): Deck {
  if (!deck.cards.some((card) => card.id === cardId)) return deck

  return { ...deck, cards: deck.cards.filter((card) => card.id !== cardId), updatedAt: now }
}

export function renameDeck(deck: Deck, name: string, now: string): Deck {
  return { ...deck, name, updatedAt: now }
}

/** Empties the deck but keeps its name. */
export function clearDeck(deck: Deck, now: string): Deck {
  if (deck.cards.length === 0) return deck
  return { ...deck, cards: [], updatedAt: now }
}

// Times are passed in, so the reducer stays pure and easy to test.
export type DeckAction =
  | { type: 'add'; card: Card; now: string }
  | { type: 'remove'; cardId: string; now: string }
  | { type: 'rename'; name: string; now: string }
  | { type: 'clear'; now: string }
  /** Puts back an earlier deck, for Undo. */
  | { type: 'restore'; deck: Deck }

export function deckReducer(deck: Deck, action: DeckAction): Deck {
  switch (action.type) {
    case 'add':
      return addCard(deck, action.card, action.now)
    case 'remove':
      return removeCard(deck, action.cardId, action.now)
    case 'rename':
      return renameDeck(deck, action.name, action.now)
    case 'clear':
      return clearDeck(deck, action.now)
    case 'restore':
      return action.deck
  }
}

export const CURVE_TOP = 7

/** Non-land cards by mana value, from 0 to 7, where the last bucket is 7 or more. */
export function manaCurve(deck: Deck): number[] {
  const curve = Array.from({ length: CURVE_TOP + 1 }, () => 0)
  for (const card of deck.cards) {
    if (isLand(card)) continue
    const bucket = Math.min(Math.floor(card.manaValue), CURVE_TOP)
    curve[bucket] = (curve[bucket] ?? 0) + card.quantity
  }
  return curve
}

export interface CardGroup {
  label: string
  count: number
  cards: DeckCard[]
}

function byCurve(a: DeckCard, b: DeckCard): number {
  return a.manaValue - b.manaValue || a.name.localeCompare(b.name)
}

/** Creatures, other spells, then lands, each sorted by mana value. Empty groups are left out. */
export function groupCards(deck: Deck): CardGroup[] {
  const groups: CardGroup[] = [
    { label: 'Creatures', count: 0, cards: [] },
    { label: 'Other spells', count: 0, cards: [] },
    { label: 'Lands', count: 0, cards: [] },
  ]
  for (const card of deck.cards) {
    const group = isLand(card) ? groups[2] : /\bCreature\b/.test(card.typeLine) ? groups[0] : groups[1]
    if (!group) continue
    group.cards.push(card)
    group.count += card.quantity
  }
  for (const group of groups) group.cards.sort(byCurve)
  return groups.filter((group) => group.cards.length > 0)
}

/** The usual plain-text deck list: one "4 Lightning Bolt" line per card. */
export function deckToText(deck: Deck): string {
  return groupCards(deck)
    .flatMap((group) => group.cards.map((card) => `${card.quantity} ${card.name}`))
    .join('\n')
}
