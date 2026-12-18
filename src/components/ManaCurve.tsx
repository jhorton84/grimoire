import { CURVE_TOP, manaCurve, type Deck } from '../deck/deck.ts'

export default function ManaCurve({ deck }: { deck: Deck }) {
  const curve = manaCurve(deck)
  const tallest = Math.max(1, ...curve)
  const summary = curve
    .map((count, value) => `${count} at ${value === CURVE_TOP ? `${CURVE_TOP} or more` : value}`)
    .join(', ')

  return (
    <figure className="curve">
      <figcaption>
        <span className="section-label">Mana curve</span>
        <span className="curve-note">lands not counted</span>
      </figcaption>
      <div className="curve-bars" role="img" aria-label={`Mana curve: ${summary}`}>
        {curve.map((count, value) => (
          <div className="curve-column" key={value}>
            <span className="curve-count">{count > 0 ? count : ''}</span>
            <span className="curve-bar" style={{ height: `${(count / tallest) * 100}%` }} />
            <span className="curve-value">{value === CURVE_TOP ? `${CURVE_TOP}+` : value}</span>
          </div>
        ))}
      </div>
    </figure>
  )
}
