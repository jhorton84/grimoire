import { describe, expect, it } from 'vitest'
import {
  addCard,
  cardCount,
  createDeck,
  deckToText,
  groupCards,
  landCount,
  clearDeck,
  deckReducer,
  manaCurve,
  removeCard,
  type Deck,
} from './deck.ts'
import { testCard } from './testCards.ts'

const NOW = '2026-12-17T12:00:00.000Z'
const LATER = '2026-12-17T13:00:00.000Z'
const bolt = testCard({ id: 'bolt', name: 'Lightning Bolt' })
const forest = testCard({ id: 'forest', name: 'Forest', typeLine: 'Basic Land — Forest', manaValue: 0, maxCopies: null })

function deckWith(...cards: Parameters<typeof addCard>[1][]): Deck {
  return cards.reduce((deck, card) => addCard(deck, card, NOW), createDeck(NOW))
}

describe('addCard', () => {
  it('adds a new card with one copy', () => {
    const deck = addCard(createDeck(NOW), bolt, LATER)
    expect(deck.cards).toEqual([{ ...bolt, quantity: 1 }])
    expect(deck.updatedAt).toBe(LATER)
  })

  it('stops at four copies', () => {
    const deck = deckWith(bolt, bolt, bolt, bolt, bolt)
    expect(cardCount(deck)).toBe(4)
  })

  it('returns the same deck when the limit is reached', () => {
    const full = deckWith(bolt, bolt, bolt, bolt)
    expect(addCard(full, bolt, LATER)).toBe(full)
  })

  it('allows any number of basic lands', () => {
    const deck = deckWith(...Array.from({ length: 20 }, () => forest))
    expect(cardCount(deck)).toBe(20)
  })

  it('does not change the original deck', () => {
    const empty = createDeck(NOW)
    addCard(empty, bolt, LATER)
    expect(empty.cards).toEqual([])
  })
})

describe('removeCard', () => {
  it('removes one copy', () => {
    const deck = removeCard(deckWith(bolt, bolt), 'bolt', LATER)
    expect(cardCount(deck)).toBe(1)
  })

  it('removes the card when its last copy goes', () => {
    const deck = removeCard(deckWith(bolt, forest), 'bolt', LATER)
    expect(deck.cards.map((card) => card.id)).toEqual(['forest'])
  })

  it('ignores cards that are not in the deck', () => {
    const deck = deckWith(bolt)
    expect(removeCard(deck, 'missing', LATER)).toBe(deck)
  })
})

describe('clearDeck', () => {
  it('removes every card but keeps the name', () => {
    const named = { ...deckWith(bolt, forest), name: 'Burn' }
    expect(clearDeck(named, LATER)).toEqual({ name: 'Burn', cards: [], updatedAt: LATER })
  })

  it('returns the same deck when it is already empty', () => {
    const empty = createDeck(NOW)
    expect(clearDeck(empty, LATER)).toBe(empty)
  })
})

describe('deckReducer', () => {
  it('adds, removes and renames', () => {
    let deck = deckReducer(createDeck(NOW), { type: 'add', card: bolt, now: LATER })
    deck = deckReducer(deck, { type: 'add', card: bolt, now: LATER })
    deck = deckReducer(deck, { type: 'remove', cardId: 'bolt', now: LATER })
    deck = deckReducer(deck, { type: 'rename', name: 'Burn', now: LATER })
    expect(deck).toEqual({ name: 'Burn', cards: [{ ...bolt, quantity: 1 }], updatedAt: LATER })
  })

  it('undoes a clear by restoring the earlier deck', () => {
    const before = deckWith(bolt, forest)
    const cleared = deckReducer(before, { type: 'clear', now: LATER })
    expect(cleared.cards).toEqual([])
    expect(deckReducer(cleared, { type: 'restore', deck: before })).toBe(before)
  })

  it('keeps the same deck object when nothing changes', () => {
    const deck = deckWith(bolt)
    expect(deckReducer(deck, { type: 'remove', cardId: 'missing', now: LATER })).toBe(deck)
  })
})

describe('landCount', () => {
  it('counts every copy of every land, and nothing else', () => {
    expect(landCount(deckWith(bolt, forest, forest, forest))).toBe(3)
    expect(landCount(deckWith(bolt))).toBe(0)
  })
})

describe('manaCurve', () => {
  it('counts non-land copies by mana value, with 7 or more in the last bucket', () => {
    const giant = testCard({ id: 'giant', manaValue: 9, typeLine: 'Creature — Giant' })
    const curve = manaCurve(deckWith(bolt, bolt, giant, forest, forest))
    expect(curve).toEqual([0, 2, 0, 0, 0, 0, 0, 1])
  })
})

describe('groupCards and deckToText', () => {
  const elf = testCard({ id: 'elf', name: 'Llanowar Elves', typeLine: 'Creature — Elf Druid' })
  const deck = deckWith(forest, bolt, elf, elf, forest)

  it('groups creatures, other spells and lands, leaving out empty groups', () => {
    expect(groupCards(deck).map((group) => [group.label, group.count])).toEqual([
      ['Creatures', 2],
      ['Other spells', 1],
      ['Lands', 2],
    ])
  })

  it('writes one "quantity name" line per card', () => {
    expect(deckToText(deck)).toBe('2 Llanowar Elves\n1 Lightning Bolt\n2 Forest')
  })
})
