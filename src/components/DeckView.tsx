import { useState } from 'react'
import {
  cardCount,
  DEFAULT_DECK_NAME,
  groupCards,
  landCount,
  MIN_DECK_SIZE,
  SUGGESTED_LANDS,
  type Deck,
  type DeckCard,
} from '../deck/deck.ts'
import CardControls from './CardControls.tsx'
import CardImage from './CardImage.tsx'
import ManaCurve from './ManaCurve.tsx'

interface Props {
  deck: Deck
  onAddOne: (card: DeckCard) => void
  onRemoveOne: (cardId: string) => void
  onRename: (name: string) => void
  onCopy: () => void
  onClear: () => void
}

export default function DeckView({ deck, onAddOne, onRemoveOne, onRename, onCopy, onClear }: Props) {
  const count = cardCount(deck)
  const groups = groupCards(deck)
  const missing = MIN_DECK_SIZE - count
  const lands = landCount(deck)
  // In the list, one card at a time can be opened to show its image.
  const [openId, setOpenId] = useState<string | null>(null)

  return (
    <div className="deck">
      <label className="deck-name">
        <span className="visually-hidden">Deck name</span>
        <input
          id="deck-name"
          value={deck.name}
          onChange={(event) => onRename(event.target.value)}
          onBlur={(event) => {
            if (!event.target.value.trim()) onRename(DEFAULT_DECK_NAME)
          }}
        />
      </label>

      <div className="deck-count">
        <p>
          <strong>{count}</strong> / {MIN_DECK_SIZE} cards
          <span className="deck-hint">
            {missing > 0 ? ` · ${missing} more to go` : ' · a full deck'}
          </span>
        </p>
        <div className="meter" aria-hidden="true">
          <span style={{ width: `${Math.min(count / MIN_DECK_SIZE, 1) * 100}%` }} />
        </div>
      </div>

      {count === 0 ? (
        <p className="deck-empty">Your deck is empty. Choose a card from your search results to add it.</p>
      ) : (
        <>
          <ManaCurve deck={deck} />
          <p className="land-hint">
            <span className="section-label">Lands</span> <strong>{lands}</strong>
            <span className="curve-note">
              {' '}
              · most decks run {SUGGESTED_LANDS.min}–{SUGGESTED_LANDS.max}
            </span>
          </p>
          {/* Above the list, so a full deck's long list doesn't push them out of reach. */}
          <div className="deck-actions" role="group" aria-label="Deck actions">
            <button
              id="deck-copy"
              type="button"
              className="secondary"
              aria-label="Copy deck list"
              onClick={onCopy}
            >
              Copy list
            </button>
            {/* The print stylesheet swaps the page for PrintDeck; "Save as PDF" is in the print dialog. */}
            <button
              id="deck-print"
              type="button"
              className="secondary"
              aria-label="Print deck"
              onClick={() => window.print()}
            >
              Print
            </button>
            <button id="deck-clear" type="button" className="text-button deck-clear" onClick={onClear}>
              Clear deck
            </button>
          </div>
          {groups.map((group) => (
            <section key={group.label} className="deck-group">
              <h3>
                {group.label} <span>{group.count}</span>
              </h3>
              <ul>
                {group.cards.map((card) => {
                  const isOpen = openId === card.id
                  return (
                    <li key={card.id} className="deck-row">
                      <span className="deck-quantity">{card.quantity}</span>
                      <button
                        type="button"
                        className="deck-card-name"
                        aria-expanded={isOpen}
                        aria-label={`${card.name}: ${isOpen ? 'hide' : 'show'} card`}
                        onClick={() => setOpenId(isOpen ? null : card.id)}
                      >
                        {card.name}
                      </button>
                      <CardControls card={card} onAddOne={onAddOne} onRemoveOne={onRemoveOne} />
                      {isOpen && (
                        <div className="deck-preview">
                          <CardImage card={card} />
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </>
      )}
    </div>
  )
}

