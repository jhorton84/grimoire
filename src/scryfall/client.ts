import { toCard, type Card } from './card.ts'
import type { ScryfallError, ScryfallList } from './types.ts'

// Scryfall allows 2 searches a second, and a 429 blocks access for 30 seconds.
export const SEARCH_GAP_MS = 500
export const RATE_LIMIT_PAUSE_MS = 30_000
const CACHE_SIZE = 100
/** Scryfall's fixed page size for search results. */
export const PAGE_SIZE = 175

export interface SearchPage {
  cards: Card[]
  total: number
}

export class RateLimitedError extends Error {
  retryAt: number

  constructor(retryAt: number) {
    super('Scryfall asked us to slow down. Searching is paused for 30 seconds.')
    this.name = 'RateLimitedError'
    this.retryAt = retryAt
  }
}

export class SearchError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'SearchError'
  }
}

let nextSlot = 0
let pausedUntil = 0
const cache = new Map<string, SearchPage>()

function isList(body: unknown): body is ScryfallList {
  return typeof body === 'object' && body !== null && (body as ScryfallList).object === 'list'
}

function isError(body: unknown): body is ScryfallError {
  return typeof body === 'object' && body !== null && (body as ScryfallError).object === 'error'
}

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason)
      return
    }
    const onAbort = () => {
      clearTimeout(timer)
      reject(signal.reason)
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    signal.addEventListener('abort', onAbort, { once: true })
  })
}

function remember(url: string, page: SearchPage): SearchPage {
  cache.set(url, page)
  if (cache.size > CACHE_SIZE) {
    const oldest = cache.keys().next().value
    if (oldest !== undefined) cache.delete(oldest)
  }
  return page
}

/**
 * Fetches one page of search results. Every request takes the next free 500ms slot, so
 * requests stay spaced out however they're triggered. Repeat URLs come from memory.
 */
export async function fetchSearchPage(url: string, signal: AbortSignal): Promise<SearchPage> {
  const cached = cache.get(url)
  if (cached) return cached

  if (Date.now() < pausedUntil) throw new RateLimitedError(pausedUntil)

  const slot = Math.max(Date.now(), nextSlot)
  nextSlot = slot + SEARCH_GAP_MS
  await wait(slot - Date.now(), signal)

  let response: Response
  try {
    response = await fetch(url, { headers: { Accept: 'application/json' }, signal })
  } catch (error) {
    if (signal.aborted) throw error
    throw new SearchError('Couldn’t reach Scryfall. Check your connection and try again.')
  }

  if (response.status === 429) {
    pausedUntil = Date.now() + RATE_LIMIT_PAUSE_MS
    throw new RateLimitedError(pausedUntil)
  }

  const body: unknown = await response.json().catch(() => null)

  // Scryfall answers "no matches" with a 404, not an empty list.
  if (response.status === 404 && isError(body) && body.code === 'not_found') {
    return remember(url, { cards: [], total: 0 })
  }

  if (!response.ok || !isList(body)) {
    throw new SearchError(isError(body) ? body.details : `Scryfall returned an error (${response.status}).`)
  }

  return remember(url, {
    cards: body.data.map(toCard).filter((card): card is Card => card !== null),
    total: body.total_cards ?? body.data.length,
  })
}
