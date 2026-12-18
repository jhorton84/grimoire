import { groupCards, type Deck, type DeckCard } from '../deck/deck.ts'
import CardControls from './CardControls.tsx'
import CardImage from './CardImage.tsx'

interface Props {
  /** The deck, already narrowed to the cards that match the filters. */
  deck: Deck
  onAddOne: (card: DeckCard) => void
  onRemoveOne: (cardId: string) => void
}

/** The deck as full-size cards in the main area, grouped like the deck panel. */
export default function DeckGrid({ deck, onAddOne, onRemoveOne }: Props) {
  return (
    <div className="deck-grid">
      {groupCards(deck).map((group) => (
        <section key={group.label}>
          <h2 className="deck-grid-heading">
            {group.label} <span>{group.count}</span>
          </h2>
          <ul className="results">
            {group.cards.map((card) => (
              <li key={card.id} className="tile">
                <CardImage card={card} />
                <div className="tile-controls">
                  <span className="tile-quantity">×{card.quantity}</span>
                  <CardControls card={card} onAddOne={onAddOne} onRemoveOne={onRemoveOne} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
