import { COLORS, type Color, type SearchFilters } from '../scryfall/query.ts'
import SetPicker from './SetPicker.tsx'

const TYPE_SUGGESTIONS = [
  'Creature',
  'Instant',
  'Sorcery',
  'Artifact',
  'Enchantment',
  'Planeswalker',
  'Land',
  'Battle',
  'Legendary',
]

interface Props {
  filters: SearchFilters
  onChange: (filters: SearchFilters) => void
  onSearch: () => void
  /** Empties the filters and the results they produced. */
  onClear: () => void
  /** False when no filter is set, so there is nothing to search for. */
  canSearch: boolean
  /** True when the filters differ from the results on screen. */
  changed: boolean
}

export default function SearchForm({ filters, onChange, onSearch, onClear, canSearch, changed }: Props) {
  const set = (changes: Partial<SearchFilters>) => onChange({ ...filters, ...changes })

  // Colorless is already exact, so the option only applies to real colors.
  const hasColors = filters.colors.some((color) => color !== 'C')

  // Colorless can't be combined with colors, so picking one clears the other.
  const toggleColor = (code: Color) => {
    if (filters.colors.includes(code)) {
      set({ colors: filters.colors.filter((color) => color !== code) })
    } else if (code === 'C') {
      set({ colors: ['C'] })
    } else {
      set({ colors: [...filters.colors.filter((color) => color !== 'C'), code] })
    }
  }

  return (
    <form
      className="filters"
      role="search"
      onSubmit={(event) => {
        event.preventDefault()
        if (canSearch) onSearch()
      }}
    >
      <div className="filters-fields">
        <label>
          Name
          <input
            id="filter-name"
            type="search"
            value={filters.name}
            placeholder="Lightning Bolt"
            autoComplete="off"
            onChange={(event) => set({ name: event.target.value })}
          />
        </label>
        <label>
          Rules text
          <input
            id="filter-text"
            type="search"
            value={filters.text}
            placeholder="draw a card"
            autoComplete="off"
            onChange={(event) => set({ text: event.target.value })}
          />
        </label>
        <label>
          Type
          <input
            id="filter-type"
            type="search"
            list="type-suggestions"
            value={filters.type}
            placeholder="Creature"
            autoComplete="off"
            onChange={(event) => set({ type: event.target.value })}
          />
          <datalist id="type-suggestions">
            {TYPE_SUGGESTIONS.map((type) => (
              <option key={type} value={type} />
            ))}
          </datalist>
        </label>
        <SetPicker value={filters.set} onChange={(code) => set({ set: code })} />
      </div>

      <fieldset className="colors">
        <legend>Colors</legend>
        {COLORS.map((color) => (
          <button
            key={color.code}
            id={`filter-color-${color.code}`}
            type="button"
            className={`color color-${color.code}`}
            aria-pressed={filters.colors.includes(color.code)}
            onClick={() => toggleColor(color.code)}
          >
            {color.label}
          </button>
        ))}
        <label className="exact-toggle">
          <input
            id="filter-exact"
            type="checkbox"
            checked={filters.exact}
            disabled={!hasColors}
            onChange={(event) => set({ exact: event.target.checked })}
          />
          Exactly these colors
        </label>
      </fieldset>

      <div className="filters-actions">
        <button id="search-submit" type="submit" className="primary" disabled={!canSearch}>
          Search
        </button>
        <button
          id="filter-clear"
          type="button"
          className="text-button"
          onClick={onClear}
        >
          Clear all
        </button>
        {changed && <p className="filters-changed">Filters changed. Search to update the results.</p>}
      </div>
    </form>
  )
}
