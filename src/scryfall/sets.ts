/** A Magic set, as the set picker shows it. */
export interface MtgSet {
  code: string
  name: string
  /** YYYY-MM-DD */
  releasedAt: string
  iconUrl: string
}

interface ScryfallSet {
  code: string
  name: string
  set_type: string
  released_at?: string
  digital: boolean
  icon_svg_uri?: string
}

// Sets people build decks from. Scryfall also lists promo, token, memorabilia and
// digital-only sets, which would bury these.
const DECK_SET_TYPES = new Set([
  'core',
  'expansion',
  'masters',
  'draft_innovation',
  'commander',
  'starter',
  'funny',
  'duel_deck',
  'from_the_vault',
  'spellbook',
  'premium_deck',
  'box',
  'planechase',
  'archenemy',
  'arsenal',
  'eternal',
])

const SETS_URL = 'https://api.scryfall.com/sets'
export const SETS_KEY = 'grimoire:sets'
const KEEP_FOR_MS = 24 * 60 * 60 * 1000

/** Today in the user's time zone, as YYYY-MM-DD. */
export function localToday(date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Paper sets people build from, already released, newest first. */
export function toSetList(sets: ScryfallSet[], today: string): MtgSet[] {
  return sets
    .filter(
      (set) =>
        DECK_SET_TYPES.has(set.set_type) &&
        !set.digital &&
        set.released_at !== undefined &&
        set.released_at <= today &&
        set.icon_svg_uri !== undefined,
    )
    .map((set) => ({
      code: set.code,
      name: set.name,
      releasedAt: set.released_at ?? '',
      iconUrl: set.icon_svg_uri ?? '',
    }))
    .sort((a, b) => b.releasedAt.localeCompare(a.releasedAt) || a.name.localeCompare(b.name))
}

function simplify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()
}

/**
 * Sets matching what was typed: an exact code first, then names starting with it, then names
 * containing it. Accents are ignored. Order within each group stays newest first.
 */
export function matchSets(sets: MtgSet[], typed: string): MtgSet[] {
  const search = simplify(typed)
  if (!search) return sets

  const exactCode: MtgSet[] = []
  const starts: MtgSet[] = []
  const contains: MtgSet[] = []
  for (const set of sets) {
    const name = simplify(set.name)
    if (set.code === search) exactCode.push(set)
    else if (name.startsWith(search)) starts.push(set)
    else if (name.includes(search) || set.code.startsWith(search)) contains.push(set)
  }
  return [...exactCode, ...starts, ...contains]
}

type KeyValueStore = Pick<Storage, 'getItem' | 'setItem'>

/** The saved set list, if it's under a day old. */
export function cachedSets(storage: KeyValueStore, now: number): MtgSet[] | null {
  try {
    const parsed: unknown = JSON.parse(storage.getItem(SETS_KEY) ?? 'null')
    if (typeof parsed !== 'object' || parsed === null) return null
    const { savedAt, sets } = parsed as { savedAt?: unknown; sets?: unknown }
    if (typeof savedAt !== 'number' || now - savedAt > KEEP_FOR_MS || !Array.isArray(sets)) return null
    return sets as MtgSet[]
  } catch {
    return null
  }
}

export function cacheSets(storage: KeyValueStore, sets: MtgSet[], now: number): void {
  try {
    storage.setItem(SETS_KEY, JSON.stringify({ savedAt: now, sets }))
  } catch {
    // Not worth bothering anyone about: the list is fetched again next time.
  }
}

export async function fetchSets(signal: AbortSignal): Promise<MtgSet[]> {
  const response = await fetch(SETS_URL, { headers: { Accept: 'application/json' }, signal })
  if (!response.ok) throw new Error(`Scryfall returned an error (${response.status}).`)
  const body = (await response.json()) as { data?: ScryfallSet[] }
  return toSetList(body.data ?? [], localToday())
}
