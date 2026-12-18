import { useCallback, useEffect, useReducer, useState } from 'react'
import DeckView from './components/DeckView.tsx'
import Footer from './components/Footer.tsx'
import PrintDeck from './components/PrintDeck.tsx'
import SearchPanel from './components/SearchPanel.tsx'
import Tips from './components/Tips.tsx'
import Toast, { type Notice } from './components/Toast.tsx'
import { cardCount, createDeck, deckReducer, deckToText, MIN_DECK_SIZE, type Deck } from './deck/deck.ts'
import type { Card } from './scryfall/card.ts'
import { browserStorage, loadDeck, saveDeck } from './storage/storage.ts'

const PORTFOLIO_URL = 'https://jhorton84.github.io/Portfolio/grimoire/'

const now = () => new Date().toISOString()

function loadInitial(): { deck: Deck; warning: string | null } {
  const storage = browserStorage()
  const loaded = storage
    ? loadDeck(storage)
    : { deck: null, warning: 'This browser is blocking storage, so your deck won’t be saved.' }
  return { deck: loaded.deck ?? createDeck(now()), warning: loaded.warning }
}

export default function App() {
  const [initial] = useState(loadInitial)
  const [deck, dispatch] = useReducer(deckReducer, initial.deck)
  const [notice, setNotice] = useState<Notice | null>(
    initial.warning ? { message: initial.warning } : null,
  )
  const [sheetOpen, setSheetOpen] = useState(false)

  const count = cardCount(deck)

  // The deck saves itself after every change. Saving is the external system this effect syncs
  // with, so reporting a failed save from here is intended.
  useEffect(() => {
    const storage = browserStorage()
    if (storage && !saveDeck(storage, deck)) {
      // oxlint-disable-next-line react/set-state-in-effect
      setNotice({ message: 'Your browser’s storage is full or blocked, so this change wasn’t saved.' })
    }
  }, [deck])

  const dismiss = useCallback(() => setNotice(null), [])

  const add = (card: Card) => dispatch({ type: 'add', card, now: now() })

  const copyList = async () => {
    try {
      await navigator.clipboard.writeText(deckToText(deck))
      setNotice({ message: `Copied ${count} ${count === 1 ? 'card' : 'cards'} as text.` })
    } catch {
      setNotice({ message: 'Your browser didn’t allow copying. Try again from a normal tab.' })
    }
  }

  const clear = () => {
    const before = deck
    dispatch({ type: 'clear', now: now() })
    setNotice({
      message: `Cleared ${count} ${count === 1 ? 'card' : 'cards'}.`,
      action: { label: 'Undo', run: () => dispatch({ type: 'restore', deck: before }) },
    })
  }

  return (
    <div className="app">
      <header className="topbar">
        <h1>The Grimoire</h1>
        <nav className="topbar-links" aria-label="About">
          <Tips />
          <a href={PORTFOLIO_URL}>About this app</a>
        </nav>
      </header>

      <div className="workspace">
        <SearchPanel
          deck={deck}
          onAdd={add}
          onRemoveOne={(cardId) => dispatch({ type: 'remove', cardId, now: now() })}
        />

        <aside className={sheetOpen ? 'sidebar is-open' : 'sidebar'} aria-label="Your deck">
          {/* On phones the deck is a bar along the bottom that opens into a full panel. */}
          <button
            id="sheet-toggle"
            type="button"
            className="sheet-toggle"
            aria-expanded={sheetOpen}
            onClick={() => setSheetOpen((open) => !open)}
          >
            <span className="sheet-name">{deck.name}</span>
            <span>
              {count} / {MIN_DECK_SIZE} · {sheetOpen ? 'Hide' : 'Show'}
            </span>
          </button>

          <div className="sidebar-body">
            <DeckView
              deck={deck}
              onAddOne={add}
              onRemoveOne={(cardId) => dispatch({ type: 'remove', cardId, now: now() })}
              onRename={(name) => dispatch({ type: 'rename', name, now: now() })}
              onCopy={copyList}
              onClear={clear}
            />
          </div>
        </aside>
      </div>

      <Footer />
      {notice && <Toast notice={notice} onDismiss={dismiss} />}
      <PrintDeck deck={deck} />
    </div>
  )
}
