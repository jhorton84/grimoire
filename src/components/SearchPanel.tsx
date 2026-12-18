import { useEffect, useRef, useState } from 'react'
import { canAddCard, cardCount, copiesOf, type Deck, type DeckCard } from '../deck/deck.ts'
import type { Card } from '../scryfall/card.ts'
import { buildQuery, EMPTY_FILTERS, matchesFilters, type SearchFilters } from '../scryfall/query.ts'
import { useCardSearch } from '../scryfall/useCardSearch.ts'
import CardImage from './CardImage.tsx'
import DeckGrid from './DeckGrid.tsx'
import Pagination from './Pagination.tsx'
import SearchForm from './SearchForm.tsx'

const EXAMPLES: { label: string; filters: SearchFilters }[] = [
  { label: 'Lightning Bolt', filters: { ...EMPTY_FILTERS, name: 'lightning bolt' } },
  { label: 'Green creatures', filters: { ...EMPTY_FILTERS, type: 'creature', colors: ['G'] } },
  { label: 'Cards that draw', filters: { ...EMPTY_FILTERS, text: 'draw a card' } },
  { label: 'Dragons', filters: { ...EMPTY_FILTERS, type: 'dragon' } },
]

type Mode = 'scryfall' | 'deck'

interface Props {
  deck: Deck
  onAdd: (card: Card) => void
  onRemoveOne: (cardId: string) => void
}

/** The main area: search Scryfall, or look through your own deck with the same filters. */
export default function SearchPanel({ deck, onAdd, onRemoveOne }: Props) {
  const [mode, setMode] = useState<Mode>('scryfall')
  // One filter form for both views. Each view keeps what was last searched in it, and searches
  // only run when asked, so picking several filters doesn't fire a search for each one.
  const [filters, setFilters] = useState<SearchFilters>(EMPTY_FILTERS)
  const [scryfallQuery, setScryfallQuery] = useState('')
  const [deckFilters, setDeckFilters] = useState<SearchFilters>(EMPTY_FILTERS)
  const search = useCardSearch(scryfallQuery)
  const draft = buildQuery(filters)

  /** Runs the search in a view. Scryfall needs at least one filter; the deck shows everything without. */
  const searchIn = (target: Mode, chosen: SearchFilters) => {
    if (target === 'deck') setDeckFilters(chosen)
    else if (buildQuery(chosen)) setScryfallQuery(buildQuery(chosen))
  }

  const switchTo = (target: Mode) => {
    setMode(target)
    searchIn(target, filters)
  }

  // Clear all starts both views over: Scryfall back to its examples, My deck back to every card.
  const clearAll = () => {
    setFilters(EMPTY_FILTERS)
    setScryfallQuery('')
    setDeckFilters(EMPTY_FILTERS)
  }

  const runExample = (example: SearchFilters) => {
    setFilters(example)
    searchIn('scryfall', example)
  }

  const shownDeck: Deck = { ...deck, cards: deck.cards.filter((card) => matchesFilters(card, deckFilters)) }
  const deckTotal = cardCount(deck)
  const deckShown = cardCount(shownDeck)
  const deckQuery = buildQuery(deckFilters)

  const scroller = useRef<HTMLDivElement>(null)

  // New results start at the top. On wide screens the results panel scrolls; on phones the page does.
  useEffect(() => {
    const element = scroller.current
    if (!element) return
    element.scrollTop = 0
    if (element.getBoundingClientRect().top < 0) element.scrollIntoView({ block: 'start' })
  }, [mode, search.query, search.page, deckQuery])

  let status = ''
  if (mode === 'deck') {
    if (deckTotal === 0) status = 'Your deck is empty.'
    else if (deckShown === 0) status = 'No cards in your deck match these filters.'
    else if (deckQuery) status = `${deckShown} of ${deckTotal} cards in your deck`
    else status = `${deckTotal} ${deckTotal === 1 ? 'card' : 'cards'} in your deck`
  } else if (search.status === 'loading' && search.cards.length === 0) status = 'Searching…'
  else if (search.status === 'loading') status = 'Loading…'
  else if (search.status === 'ready' && search.total === 0) status = 'No cards match that search.'
  else if (search.status === 'ready') {
    status = `${search.total.toLocaleString()} ${search.total === 1 ? 'card' : 'cards'}`
    if (search.totalPages > 1) status += ` · page ${search.page} of ${search.totalPages}`
  }

  const shownQuery = mode === 'deck' ? deckQuery : scryfallQuery
  const canSearch = mode === 'deck' || (draft !== '' && search.retryAt === null)
  const changed =
    draft !== shownQuery && (mode === 'deck' ? deckQuery !== '' || draft !== '' : scryfallQuery !== '' && draft !== '')

  return (
    <section className="search" aria-label={mode === 'deck' ? 'My deck' : 'Card search'}>
      <div className="mode-switch" role="group" aria-label="Look through">
        <button
          id="mode-scryfall"
          type="button"
          aria-pressed={mode === 'scryfall'}
          onClick={() => switchTo('scryfall')}
        >
          Search Scryfall
        </button>
        <button id="mode-deck" type="button" aria-pressed={mode === 'deck'} onClick={() => switchTo('deck')}>
          My deck ({deckTotal})
        </button>
      </div>

      <SearchForm
        filters={filters}
        onChange={setFilters}
        onSearch={() => searchIn(mode, filters)}
        onClear={clearAll}
        canSearch={canSearch}
        changed={changed}
      />

      <div className="search-bar">
        <p className="search-status" role="status">
          {status}
        </p>
        {mode === 'scryfall' && (
          <Pagination
            page={search.page}
            totalPages={search.totalPages}
            disabled={search.retryAt !== null}
            onPage={search.goToPage}
          />
        )}
      </div>

      {mode === 'scryfall' && search.error && (
        <div className="search-error" role="alert">
          <p>{search.error}</p>
          <button id="search-retry" type="button" onClick={search.retry} disabled={search.retryAt !== null}>
            Try again
          </button>
        </div>
      )}

      <div className="results-scroll" ref={scroller}>
        {mode === 'deck' ? (
          deckTotal === 0 ? (
            <p className="deck-grid-empty">
              Your deck is empty. Switch to <strong>Search Scryfall</strong> to find cards to add.
            </p>
          ) : (
            <DeckGrid
              deck={shownDeck}
              onAddOne={(card: DeckCard) => onAdd(card)}
              onRemoveOne={onRemoveOne}
            />
          )
        ) : (
          <>
            {search.status === 'idle' && (
              <div className="examples">
                <p>Set your filters and press Search, or try one of these:</p>
                <ul>
                  {EXAMPLES.map((example) => (
                    <li key={example.label}>
                      <button type="button" onClick={() => runExample(example.filters)}>
                        {example.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {search.cards.length > 0 && (
              <ul className="results">
                {search.cards.map((card) => {
                  const inDeck = copiesOf(deck, card.id)
                  const canAdd = canAddCard(deck, card)
                  return (
                    <li key={card.id} className="tile">
                      <CardImage
                        card={card}
                        action={{
                          label: `Add ${card.name} to deck`,
                          onClick: () => onAdd(card),
                          disabled: !canAdd,
                        }}
                      />
                      <p className="tile-meta">
                        {inDeck > 0 && <span className="in-deck">{inDeck} in deck</span>}
                        {!canAdd && <span>Limit reached</span>}
                      </p>
                    </li>
                  )
                })}
              </ul>
            )}
          </>
        )}
      </div>
    </section>
  )
}
