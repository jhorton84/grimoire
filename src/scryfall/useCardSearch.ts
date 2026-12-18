import { useCallback, useEffect, useRef, useState } from 'react'
import type { Card } from './card.ts'
import { fetchSearchPage, PAGE_SIZE, RateLimitedError } from './client.ts'
import { searchUrl } from './query.ts'

/** What came back for one query and page. "Loading" isn't stored: it's a result for an older request. */
interface Result {
  query: string
  page: number
  attempt: number
  cards: Card[]
  total: number
  error: string | null
  /** Set while Scryfall has paused us; searching can't resume before this time. */
  retryAt: number | null
}

export type SearchStatus = 'idle' | 'loading' | 'ready' | 'error'

function failure(error: unknown): Pick<Result, 'error' | 'retryAt'> {
  if (error instanceof RateLimitedError) return { error: error.message, retryAt: error.retryAt }
  if (error instanceof Error) return { error: error.message, retryAt: null }
  return { error: 'Something went wrong with the search.', retryAt: null }
}

/** Runs a Scryfall query. An empty query means nothing has been searched yet. */
export function useCardSearch(query: string) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<Result | null>(null)
  const controller = useRef<AbortController | null>(null)

  // The chosen page belongs to the query it was chosen for, so a new search starts on page 1.
  const [pageChoice, setPageChoice] = useState({ query: '', page: 1 })
  const page = pageChoice.query === query ? pageChoice.page : 1

  useEffect(() => {
    controller.current?.abort()
    if (!query) return

    const current = new AbortController()
    controller.current = current
    const request = { query, page, attempt }

    fetchSearchPage(searchUrl(query, page), current.signal).then(
      (found) => setResult({ ...request, cards: found.cards, total: found.total, error: null, retryAt: null }),
      (error: unknown) => {
        if (current.signal.aborted) return
        setResult({ ...request, cards: [], total: 0, ...failure(error) })
      },
    )

    return () => current.abort()
  }, [query, page, attempt])

  // Re-enable searching once Scryfall's pause is over.
  const retryAt = result?.retryAt ?? null
  useEffect(() => {
    if (retryAt === null) return
    const timer = setTimeout(
      () => setResult((previous) => previous && { ...previous, retryAt: null }),
      Math.max(0, retryAt - Date.now()),
    )
    return () => clearTimeout(timer)
  }, [retryAt])

  const isCurrent =
    result !== null && result.query === query && result.page === page && result.attempt === attempt

  let status: SearchStatus = 'idle'
  if (query && !isCurrent) status = 'loading'
  else if (query && result?.error) status = 'error'
  else if (query) status = 'ready'

  const goToPage = useCallback((next: number) => setPageChoice({ query, page: next }), [query])
  const retry = useCallback(() => setAttempt((count) => count + 1), [])

  // While a new page loads, keep showing the last results instead of flashing an empty grid.
  const shown = query ? result : null
  const total = shown?.total ?? 0
  return {
    status,
    query,
    page,
    totalPages: Math.ceil(total / PAGE_SIZE),
    cards: shown?.cards ?? [],
    total,
    error: isCurrent ? (result?.error ?? null) : null,
    retryAt,
    goToPage,
    retry,
  }
}
