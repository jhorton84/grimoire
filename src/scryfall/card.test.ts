import { describe, expect, it } from 'vitest'
import { copyLimit, toCard } from './card.ts'
import type { ScryfallCard } from './types.ts'

describe('copyLimit', () => {
  it('allows four copies of an ordinary card', () => {
    expect(copyLimit('Instant', 'Lightning Bolt deals 3 damage to any target.')).toBe(4)
  })

  it('allows any number of basic lands, including snow basics', () => {
    expect(copyLimit('Basic Land — Forest', '')).toBeNull()
    expect(copyLimit('Basic Snow Land — Island', '')).toBeNull()
  })

  it('limits nonbasic lands to four', () => {
    expect(copyLimit('Land', '{T}: Add {C}.')).toBe(4)
  })

  it('reads "any number of cards named" from rules text', () => {
    expect(
      copyLimit('Creature — Rat', 'A deck can have any number of cards named Relentless Rats.'),
    ).toBeNull()
  })

  it('reads "up to seven cards named" from rules text', () => {
    expect(
      copyLimit('Creature — Dwarf', 'A deck can have up to seven cards named Seven Dwarves.'),
    ).toBe(7)
  })
})

describe('toCard', () => {
  it('maps a single-faced card', () => {
    const card: ScryfallCard = {
      id: 'bolt',
      name: 'Lightning Bolt',
      cmc: 1,
      type_line: 'Instant',
      oracle_text: 'Lightning Bolt deals 3 damage to any target.',
      colors: ['R'],
      set: 'm10',
      image_uris: { normal: 'https://cards.scryfall.io/normal/bolt.jpg' },
    }
    expect(toCard(card)).toEqual({
      id: 'bolt',
      name: 'Lightning Bolt',
      manaValue: 1,
      typeLine: 'Instant',
      fullTypeLine: 'Instant',
      oracleText: 'Lightning Bolt deals 3 damage to any target.',
      colors: ['R'],
      set: 'm10',
      imageUrl: 'https://cards.scryfall.io/normal/bolt.jpg',
      maxCopies: 4,
    })
  })

  it('takes a double-faced card’s image and type from its front face', () => {
    const card: ScryfallCard = {
      id: 'delver',
      name: 'Delver of Secrets // Insectile Aberration',
      cmc: 1,
      type_line: 'Creature — Human Wizard // Creature — Human Insect',
      card_faces: [
        {
          name: 'Delver of Secrets',
          type_line: 'Creature — Human Wizard',
          colors: ['U'],
          oracle_text: 'At the beginning of your upkeep, look at the top card of your library.',
          image_uris: { normal: 'https://cards.scryfall.io/normal/front/delver.jpg' },
        },
        {
          name: 'Insectile Aberration',
          type_line: 'Creature — Human Insect',
          colors: ['U'],
          oracle_text: 'Flying',
          image_uris: { normal: 'https://cards.scryfall.io/normal/back/delver.jpg' },
        },
      ],
    }
    expect(toCard(card)).toMatchObject({
      imageUrl: 'https://cards.scryfall.io/normal/front/delver.jpg',
      typeLine: 'Creature — Human Wizard',
      fullTypeLine: 'Creature — Human Wizard // Creature — Human Insect',
      colors: ['U'],
      back: { name: 'Insectile Aberration', imageUrl: 'https://cards.scryfall.io/normal/back/delver.jpg' },
      maxCopies: 4,
    })
  })

  it('gives split and adventure cards no back: both halves share one image', () => {
    const card: ScryfallCard = {
      id: 'bonecrusher',
      name: 'Bonecrusher Giant // Stomp',
      cmc: 3,
      type_line: 'Creature — Giant // Instant — Adventure',
      image_uris: { normal: 'giant.jpg' },
      card_faces: [
        { name: 'Bonecrusher Giant', type_line: 'Creature — Giant' },
        { name: 'Stomp', type_line: 'Instant — Adventure' },
      ],
    }
    expect(toCard(card)).not.toHaveProperty('back')
  })

  it('counts a modal double-faced spell-land as its front face', () => {
    const card: ScryfallCard = {
      id: 'mdfc',
      name: 'Spikefield Hazard // Spikefield Cave',
      cmc: 1,
      type_line: 'Instant // Land',
      card_faces: [
        { type_line: 'Instant', image_uris: { normal: 'front.jpg' } },
        { type_line: 'Land', image_uris: { normal: 'back.jpg' } },
      ],
    }
    expect(toCard(card)?.typeLine).toBe('Instant')
  })

  it('skips cards with no image', () => {
    expect(toCard({ id: 'x', name: 'No Image' })).toBeNull()
  })
})
