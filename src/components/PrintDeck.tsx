import { cardCount, groupCards, type Deck } from '../deck/deck.ts'

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'long' })

/**
 * The deck as it prints: a plain list, no images. Hidden on screen; the print
 * stylesheet hides everything else, so Print and Cmd+P both give just this.
 */
export default function PrintDeck({ deck }: { deck: Deck }) {
  const count = cardCount(deck)
  const groups = groupCards(deck)

  return (
    <article className="print-deck">
      <header>
        <h1>{deck.name}</h1>
        <p>
          {count} {count === 1 ? 'card' : 'cards'} · {dateFormat.format(new Date(deck.updatedAt))}
        </p>
      </header>

      {groups.length === 0 ? (
        <p>This deck has no cards yet.</p>
      ) : (
        <div className="print-groups">
          {groups.map((group) => (
            <section key={group.label} className="print-group">
              <h2>
                {group.label} ({group.count})
              </h2>
              <ul>
                {group.cards.map((card) => (
                  <li key={card.id}>
                    <span className="print-quantity">{card.quantity}</span> {card.name}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <footer>Made with The Grimoire · jhorton84.github.io/grimoire</footer>
    </article>
  )
}
