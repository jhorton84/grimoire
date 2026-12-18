import type { Card } from './card.ts'

export type Color = 'W' | 'U' | 'B' | 'R' | 'G' | 'C'

export const COLORS: { code: Color; label: string }[] = [
  { code: 'W', label: 'White' },
  { code: 'U', label: 'Blue' },
  { code: 'B', label: 'Black' },
  { code: 'R', label: 'Red' },
  { code: 'G', label: 'Green' },
  { code: 'C', label: 'Colorless' },
]

export interface SearchFilters {
  name: string
  text: string
  type: string
  /** A set code such as "m10", or "" for every set. */
  set: string
  colors: Color[]
  /** Exactly these colors: white + blue finds only white-blue cards, white alone only mono-white. */
  exact: boolean
}

export const EMPTY_FILTERS: SearchFilters = {
  name: '',
  text: '',
  type: '',
  set: '',
  colors: [],
  exact: false,
}

const SEARCH_ENDPOINT = 'https://api.scryfall.com/cards/search'

function words(value: string): string[] {
  return value.replace(/"/g, ' ').split(/\s+/).filter(Boolean)
}

/**
 * Builds a Scryfall search query from the filter form.
 * - Name: bare words, which Scryfall matches against card names.
 * - Rules text: one quoted phrase, o:"draw a card".
 * - Type: one t: per word, so "legendary creature" needs both.
 * - Set: e:code.
 * - Colors: c>= means "has at least these colors"; c= means "exactly these colors".
 *   Colorless can't combine with colors.
 */
export function buildQuery(filters: SearchFilters): string {
  const parts = [...words(filters.name)]

  const text = words(filters.text).join(' ')
  if (text) parts.push(`o:"${text}"`)

  for (const word of words(filters.type)) {
    const clean = word.replace(/[^\p{L}\p{N}'-]/gu, '')
    if (clean) parts.push(`t:${clean}`)
  }

  const set = filters.set.replace(/[^a-z0-9]/gi, '')
  if (set) parts.push(`e:${set.toLowerCase()}`)

  if (filters.colors.includes('C')) {
    parts.push('c:c')
  } else if (filters.colors.length > 0) {
    const ordered = COLORS.filter((color) => filters.colors.includes(color.code))
    const codes = ordered.map((color) => color.code.toLowerCase()).join('')
    parts.push(`${filters.exact ? 'c=' : 'c>='}${codes}`)
  }

  return parts.join(' ')
}

/** Lowercase, without accents, so "Lim-Dûl" matches "lim-dul". */
function fold(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}

/** The parts of a card the filters read. */
export type FilterableCard = Pick<Card, 'name' | 'fullTypeLine' | 'oracleText' | 'colors' | 'set'>

/**
 * Checks a card against the filter form, the way buildQuery's Scryfall search would: every name
 * word in the name, the rules text as one phrase, every type word, the set, and the colors.
 */
export function matchesFilters(card: FilterableCard, filters: SearchFilters): boolean {
  const name = fold(card.name)
  if (!words(filters.name).every((word) => name.includes(fold(word)))) return false

  const text = fold(words(filters.text).join(' '))
  if (text && !fold(card.oracleText).includes(text)) return false

  const types = fold(card.fullTypeLine)
  const typeWords = words(filters.type).map((word) => word.replace(/[^\p{L}\p{N}'-]/gu, ''))
  if (!typeWords.every((word) => types.includes(fold(word)))) return false

  const set = filters.set.replace(/[^a-z0-9]/gi, '').toLowerCase()
  if (set && card.set.toLowerCase() !== set) return false

  if (filters.colors.includes('C')) return card.colors.length === 0
  const wanted = filters.colors.filter((color) => color !== 'C')
  if (wanted.length === 0) return true
  const has = (color: string) => card.colors.includes(color)
  if (!wanted.every(has)) return false
  return !filters.exact || card.colors.length === wanted.length
}

export function searchUrl(query: string, page = 1): string {
  const params = new URLSearchParams({ q: query, order: 'name' })
  if (page > 1) params.set('page', String(page))
  return `${SEARCH_ENDPOINT}?${params}`
}
