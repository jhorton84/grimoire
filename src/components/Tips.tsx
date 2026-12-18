import { useRef } from 'react'
import { MIN_DECK_SIZE, SUGGESTED_LANDS } from '../deck/deck.ts'

const COLORS = [
  {
    code: 'W',
    name: 'White',
    text: 'White is about armies and defense. Gaining life, building up strong armies of angels and defending yourself from your opponent’s attacks are common themes in white decks.',
  },
  {
    code: 'U',
    name: 'Blue',
    text: 'Blue is about knowledge and manipulation. It’s full of spells that stop your opponent from casting theirs and force them to do what you want.',
  },
  {
    code: 'B',
    name: 'Black',
    text: 'Black is about death and sacrifice. Black decks specialize in spells that kill your opponent’s creatures outright or raise them from the dead. If you want to play a powerful necromancer, black may be for you.',
  },
  {
    code: 'R',
    name: 'Red',
    text: 'Red is about fire and passion. Red spells deal damage straight to your opponent, whatever armies they have. Burn your enemies and attack fast.',
  },
  {
    code: 'G',
    name: 'Green',
    text: 'Green is about nature and creatures. Command huge armies of elves or giant behemoths. Green decks specialize in building an army quickly and attacking on the battlefield.',
  },
]

/** The 2018 version's Deck Building Tips page, as a dialog opened from the top bar. */
export default function Tips() {
  const dialog = useRef<HTMLDialogElement>(null)

  return (
    <>
      <button id="tips-open" type="button" className="link-button" onClick={() => dialog.current?.showModal()}>
        Deck-building tips
      </button>

      {/* A native dialog: Escape closes it, and clicking outside it does too. */}
      <dialog
        ref={dialog}
        className="tips"
        aria-labelledby="tips-title"
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current?.close()
        }}
      >
        <div className="tips-body">
          <header className="tips-header">
            <h2 id="tips-title">Deck-building tips</h2>
            <button type="button" className="text-button" onClick={() => dialog.current?.close()}>
              Close
            </button>
          </header>

          <section>
            <h3>60-card decks</h3>
            <ul className="tips-list">
              <li>
                You and your opponent each need a deck of at least <strong>{MIN_DECK_SIZE} cards</strong>.
              </li>
              <li>
                You can have up to <strong>4 copies</strong> of any card, except basic lands, which have no
                limit.
              </li>
              <li>
                Your spells are cast with mana, which comes from land cards. A typical deck runs about{' '}
                <strong>
                  {SUGGESTED_LANDS.min}–{SUGGESTED_LANDS.max} lands
                </strong>
                . Too many and you’ll have lots of mana but no spells to cast. Too few and you risk{' '}
                <em>mana screw</em>: not drawing enough lands to cast your spells.
              </li>
              <li>
                Decide which color or colors you’ll play, then make sure you have enough lands that make
                those colors.
              </li>
              <li>
                The mana curve shows how much your spells cost. Most decks want plenty of cheap spells to
                play early and only a few expensive ones.
              </li>
            </ul>
          </section>

          <section>
            <h3>Commander</h3>
            <p>
              Commander is a different way to build and play, usually with four players. This app builds
              60-card decks for now; a Commander mode is planned.
            </p>
            <ul className="tips-list">
              <li>
                A Commander deck is <strong>a commander + 99 cards</strong>, exactly 100 in all.
              </li>
              <li>
                Your commander is a legendary creature that leads your deck. A few other cards say they can
                be your commander too.
              </li>
              <li>
                Only <strong>one copy of each card</strong>, except basic lands.
              </li>
              <li>
                Every card must fit your commander’s <strong>color identity</strong>: the colors of the mana
                symbols on your commander, including those in its rules text. A green-and-white commander
                means only green, white and colorless cards.
              </li>
              <li>
                Your commander starts in the command zone, and you can cast it from there. If it would go to
                your graveyard or into exile, you can return it to the command zone instead. Each time you
                cast it from there, it costs 2 more than the time before.
              </li>
              <li>
                Plan on about <strong>36–38 lands</strong>, plus around 10 cards that give you extra mana.
              </li>
              <li>
                Everyone starts at <strong>40 life</strong>. A player who takes 21 combat damage from a single
                commander loses.
              </li>
              <li>
                Some commanders have <em>Partner</em>, which lets you run two commanders and 98 other cards:
                still 100 in all.
              </li>
            </ul>
          </section>

          <section>
            <h3>The five colors</h3>
            <p>
              Magic has many ways to play, for a wide range of players. Its cards come in five colors, each
              with its own strengths. Knowing them helps you build your deck, and tells you what to watch
              for from your opponent.
            </p>
            <dl className="tips-colors">
              {COLORS.map((color) => (
                <div key={color.code} className={`tips-color color-${color.code}`}>
                  <dt>{color.name}</dt>
                  <dd>{color.text}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </dialog>
    </>
  )
}
