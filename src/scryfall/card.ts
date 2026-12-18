import type { ScryfallCard } from './types.ts'

/** A card as this app uses it: only what search results and decks need. */
export interface Card {
  id: string
  name: string
  manaValue: number
  /** The front face's type line, so a modal double-faced "Sorcery // Land" counts as a sorcery. */
  typeLine: string
  /** Every face's types, as Scryfall's t: searches them: "Sorcery // Land". */
  fullTypeLine: string
  /** Rules text of every face, for filtering the deck by rules text. */
  oracleText: string
  /** Color letters, W U B R G. Empty for colorless cards and lands. */
  colors: string[]
  /** Set code of the printing that was added, such as "m10". */
  set: string
  imageUrl: string
  /** The back face of a double-faced card (transform, modal). Missing on one-faced cards. */
  back?: CardFace
  /** Most copies a deck may hold. null means any number (basic lands, Relentless Rats). */
  maxCopies: number | null
}

export interface CardFace {
  name: string
  imageUrl: string
}

export const DEFAULT_MAX_COPIES = 4

const NUMBER_WORDS: Record<string, number> = {
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
}

/** How many copies of a card a deck may hold, from its full type line and rules text. */
export function copyLimit(typeLine: string, oracleText: string): number | null {
  if (/\bBasic\b/.test(typeLine) && /\bLand\b/.test(typeLine)) return null
  if (/A deck can have any number of cards named/i.test(oracleText)) return null

  const word = /A deck can have up to (\w+) cards named/i.exec(oracleText)?.[1]?.toLowerCase()
  const limit = word ? NUMBER_WORDS[word] : undefined
  return limit ?? DEFAULT_MAX_COPIES
}

/**
 * Turns a Scryfall card into a Card, or null if it has no image to show.
 * Double-faced cards have no top-level image_uris: their images are on each face.
 */
export function toCard(card: ScryfallCard): Card | null {
  const faces = card.card_faces ?? []
  const front = faces[0]
  const imageUrl = card.image_uris?.normal ?? front?.image_uris?.normal
  if (!imageUrl) return null

  const oracleText = card.oracle_text ?? faces.map((face) => face.oracle_text ?? '').join('\n')
  const fullTypeLine = card.type_line ?? front?.type_line ?? ''

  // Split and adventure cards also have faces, but print both on one image: only flip when the back has its own.
  const backImage = card.image_uris ? undefined : faces[1]?.image_uris?.normal
  const back = backImage ? { name: faces[1]?.name ?? card.name, imageUrl: backImage } : undefined

  // Double-faced cards keep their colors on each face.
  const colors = card.colors ?? [...new Set(faces.flatMap((face) => face.colors ?? []))]

  return {
    id: card.id,
    name: card.name,
    manaValue: card.cmc ?? 0,
    typeLine: front?.type_line ?? fullTypeLine,
    fullTypeLine,
    oracleText,
    colors,
    set: card.set ?? '',
    imageUrl,
    ...(back && { back }),
    maxCopies: copyLimit(fullTypeLine, oracleText),
  }
}
