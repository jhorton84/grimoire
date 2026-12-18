import type { DeckCard } from '../deck/deck.ts'

interface Props {
  card: DeckCard
  onAddOne: (card: DeckCard) => void
  onRemoveOne: (cardId: string) => void
}

/** Remove one and add one: the same buttons in the deck list and the My deck grid. */
export default function CardControls({ card, onAddOne, onRemoveOne }: Props) {
  const atLimit = card.maxCopies !== null && card.quantity >= card.maxCopies
  return (
    <>
      <button
        type="button"
        className="step"
        aria-label={`Remove one ${card.name}`}
        onClick={() => onRemoveOne(card.id)}
      >
        −
      </button>
      <button
        type="button"
        className="step"
        aria-label={`Add one ${card.name}`}
        disabled={atLimit}
        onClick={() => onAddOne(card)}
      >
        +
      </button>
    </>
  )
}
