import { useState } from 'react'
import type { Card } from '../scryfall/card.ts'

interface Props {
  card: Card
  /** Makes the card itself a button, such as "Add to deck". The flip button stays separate. */
  action?: {
    label: string
    onClick: () => void
    disabled?: boolean
  }
}

/**
 * A card shown whole, per Scryfall's image rules: never cropped, dimmed or recolored.
 * Double-faced cards get a flip button that turns the card over to its back face.
 */
export default function CardImage({ card, action }: Props) {
  const [flipped, setFlipped] = useState(false)
  const { back } = card

  const faces = (
    <span className="card-faces">
      <img
        className="card-face"
        src={card.imageUrl}
        alt={action ? '' : card.name}
        width={488}
        height={680}
        loading="lazy"
        decoding="async"
      />
      {back && (
        <img
          className="card-face card-face-back"
          src={back.imageUrl}
          alt={action ? '' : back.name}
          width={488}
          height={680}
          loading="lazy"
          decoding="async"
        />
      )}
    </span>
  )

  return (
    <div className={`card-image${flipped ? ' is-flipped' : ''}`}>
      {action ? (
        <button
          type="button"
          className="card-image-action"
          aria-label={action.label}
          disabled={action.disabled}
          onClick={action.onClick}
        >
          {faces}
        </button>
      ) : (
        faces
      )}

      {back && (
        <button
          type="button"
          className="card-flip"
          aria-label={`Turn over ${card.name}`}
          aria-pressed={flipped}
          title={flipped ? 'Show front' : `Show back: ${back.name}`}
          onClick={() => setFlipped((value) => !value)}
        >
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path
              d="M4 12a8 8 0 0 1 13.7-5.6L20 8.7M20 4v4.7h-4.7M20 12a8 8 0 0 1-13.7 5.6L4 15.3M4 20v-4.7h4.7"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      )}
    </div>
  )
}
