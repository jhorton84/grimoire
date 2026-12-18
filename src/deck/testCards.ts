import type { Card } from '../scryfall/card.ts'

export function testCard(overrides: Partial<Card> & Pick<Card, 'id'>): Card {
  return {
    name: overrides.id,
    manaValue: 1,
    typeLine: overrides.typeLine ?? 'Instant',
    fullTypeLine: overrides.typeLine ?? 'Instant',
    oracleText: '',
    colors: [],
    set: 'tst',
    imageUrl: `https://cards.scryfall.io/normal/${overrides.id}.jpg`,
    maxCopies: 4,
    ...overrides,
  }
}
