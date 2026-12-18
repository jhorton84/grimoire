import { useEffect, useState } from 'react'
import { browserStorage } from '../storage/storage.ts'
import { cachedSets, cacheSets, fetchSets, type MtgSet } from './sets.ts'

type SetsState = { status: 'loading' | 'ready' | 'error'; sets: MtgSet[] }

function initial(): SetsState {
  const storage = browserStorage()
  const sets = storage ? cachedSets(storage, Date.now()) : null
  return sets ? { status: 'ready', sets } : { status: 'loading', sets: [] }
}

/** Every set for the picker, fetched once and kept for a day as Scryfall asks. */
export function useSets(): SetsState {
  const [state, setState] = useState(initial)
  const needsFetch = state.status === 'loading'

  useEffect(() => {
    if (!needsFetch) return
    const controller = new AbortController()
    fetchSets(controller.signal).then(
      (sets) => {
        const storage = browserStorage()
        if (storage) cacheSets(storage, sets, Date.now())
        setState({ status: 'ready', sets })
      },
      () => {
        if (!controller.signal.aborted) setState({ status: 'error', sets: [] })
      },
    )
    return () => controller.abort()
  }, [needsFetch])

  return state
}
