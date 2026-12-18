import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { matchSets, type MtgSet } from '../scryfall/sets.ts'
import { useSets } from '../scryfall/useSets.ts'

interface Props {
  /** The chosen set's code, or "" for every set. */
  value: string
  onChange: (code: string) => void
}

const yearOf = (set: MtgSet) => set.releasedAt.slice(0, 4)

/**
 * A searchable set field, following the ARIA combobox pattern: type to filter, arrow keys to
 * move, Enter to choose, Escape to close.
 */
export default function SetPicker({ value, onChange }: Props) {
  const { status, sets } = useSets()
  const listId = useId()
  const list = useRef<HTMLUListElement>(null)

  // While typing, the field shows what was typed; otherwise it shows the chosen set's name.
  const [typed, setTyped] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)

  const chosen = sets.find((set) => set.code === value)
  const matches = useMemo(() => matchSets(sets, typed ?? ''), [sets, typed])
  const text = typed ?? chosen?.name ?? (value ? value.toUpperCase() : '')

  const optionId = (index: number) => `${listId}-option-${index}`

  const choose = (set: MtgSet) => {
    onChange(set.code)
    setTyped(null)
    setOpen(false)
  }

  const clear = () => {
    onChange('')
    setTyped(null)
    setOpen(false)
  }

  const move = (index: number) => {
    const next = Math.max(0, Math.min(index, matches.length - 1))
    setActive(next)
    list.current?.querySelector(`#${CSS.escape(optionId(next))}`)?.scrollIntoView({ block: 'nearest' })
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open) {
        setOpen(true)
        setActive(0)
        return
      }
      move(active + (event.key === 'ArrowDown' ? 1 : -1))
    } else if (event.key === 'Enter' && open) {
      event.preventDefault()
      const set = matches[active]
      if (set) choose(set)
    } else if (event.key === 'Escape') {
      if (open) {
        setOpen(false)
        setTyped(null)
      } else if (value) {
        clear()
      }
    }
  }

  const unavailable = status === 'error'

  return (
    <div className="set-picker">
      <label htmlFor="filter-set">Set</label>
      <div className="set-field">
        {chosen && typed === null && <img className="set-icon" src={chosen.iconUrl} alt="" />}
        <input
          id="filter-set"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && matches[active] ? optionId(active) : undefined}
          value={text}
          placeholder={unavailable ? 'Sets unavailable' : status === 'loading' ? 'Loading sets…' : 'Any set'}
          disabled={unavailable}
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => {
            setTyped(event.target.value)
            setOpen(true)
            setActive(0)
            if (event.target.value === '') onChange('')
          }}
          onFocus={(event) => event.target.select()}
          onClick={() => setOpen(true)}
          onKeyDown={onKeyDown}
          onBlur={() => {
            setOpen(false)
            setTyped(null)
          }}
        />
        {value && (
          <button type="button" className="set-clear" aria-label="Clear set" onClick={clear}>
            ×
          </button>
        )}
      </div>

      {open && (
        <ul className="set-list" id={listId} role="listbox" aria-label="Sets" ref={list}>
          {matches.length === 0 && (
            <li className="set-empty">{status === 'loading' ? 'Loading sets…' : 'No sets match.'}</li>
          )}
          {matches.map((set, index) => (
            <li
              key={set.code}
              id={optionId(index)}
              role="option"
              aria-selected={index === active}
              className={set.code === value ? 'set-option is-chosen' : 'set-option'}
              // mousedown, not click, so choosing happens before the input loses focus.
              onMouseDown={(event) => {
                event.preventDefault()
                choose(set)
              }}
              onMouseMove={() => setActive(index)}
            >
              <img className="set-icon" src={set.iconUrl} alt="" loading="lazy" />
              <span className="set-name">{set.name}</span>
              <span className="set-meta">
                {set.code.toUpperCase()} · {yearOf(set)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
