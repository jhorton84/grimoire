import { describe, expect, it } from 'vitest'
import { buildQuery, EMPTY_FILTERS, matchesFilters, type FilterableCard, searchUrl } from './query.ts'

describe('buildQuery', () => {
  it('is empty when no filters are set', () => {
    expect(buildQuery(EMPTY_FILTERS)).toBe('')
  })

  it('searches names with bare words', () => {
    expect(buildQuery({ ...EMPTY_FILTERS, name: '  lightning   bolt ' })).toBe('lightning bolt')
  })

  it('searches rules text as one quoted phrase, dropping stray quotes', () => {
    expect(buildQuery({ ...EMPTY_FILTERS, text: 'draw "a" card' })).toBe('o:"draw a card"')
  })

  it('needs every type word', () => {
    expect(buildQuery({ ...EMPTY_FILTERS, type: 'Legendary Creature' })).toBe(
      't:Legendary t:Creature',
    )
  })

  it('ignores punctuation in types', () => {
    expect(buildQuery({ ...EMPTY_FILTERS, type: 'creature — elf' })).toBe('t:creature t:elf')
  })

  it('means "at least these colors", in WUBRG order', () => {
    expect(buildQuery({ ...EMPTY_FILTERS, colors: ['G', 'R'] })).toBe('c>=rg')
  })

  it('matches one color exactly: mono-colored cards', () => {
    expect(buildQuery({ ...EMPTY_FILTERS, colors: ['W'], exact: true })).toBe('c=w')
  })

  it('matches several colors exactly, in WUBRG order', () => {
    expect(buildQuery({ ...EMPTY_FILTERS, colors: ['U', 'W'], exact: true })).toBe('c=wu')
  })

  it('keeps colorless as is when matching exactly', () => {
    expect(buildQuery({ ...EMPTY_FILTERS, colors: ['C'], exact: true })).toBe('c:c')
  })

  it('filters by set code', () => {
    expect(buildQuery({ ...EMPTY_FILTERS, set: 'dsk' })).toBe('e:dsk')
  })

  it('uses colorless on its own', () => {
    expect(buildQuery({ ...EMPTY_FILTERS, colors: ['C'] })).toBe('c:c')
  })

  it('combines filters with spaces', () => {
    expect(
      buildQuery({
        name: 'dragon',
        text: 'flying',
        type: 'creature',
        set: 'M10',
        colors: ['R'],
        exact: false,
      }),
    ).toBe('dragon o:"flying" t:creature e:m10 c>=r')
  })
})

describe('searchUrl', () => {
  it('encodes the query and sorts by name', () => {
    expect(searchUrl('o:"draw a card"')).toBe(
      'https://api.scryfall.com/cards/search?q=o%3A%22draw+a+card%22&order=name',
    )
  })

  it('asks for a page number only after the first page', () => {
    expect(searchUrl('elf', 1)).not.toContain('page=')
    expect(searchUrl('elf', 3)).toBe('https://api.scryfall.com/cards/search?q=elf&order=name&page=3')
  })
})

describe('matchesFilters', () => {
  const card = (overrides: Partial<FilterableCard>): FilterableCard => ({
    name: 'Card',
    fullTypeLine: 'Instant',
    oracleText: '',
    colors: [],
    set: 'm10',
    ...overrides,
  })
  const bolt = card({ name: 'Lightning Bolt', oracleText: 'Lightning Bolt deals 3 damage to any target.', colors: ['R'] })
  const helix = card({ name: 'Lightning Helix', colors: ['R', 'W'], set: 'rav' })
  const delver = card({
    name: 'Delver of Secrets // Insectile Aberration',
    fullTypeLine: 'Creature — Human Wizard // Creature — Human Insect',
    colors: ['U'],
  })
  const forest = card({ name: 'Forest', fullTypeLine: 'Basic Land — Forest' })
  const filters = (changes: Partial<typeof EMPTY_FILTERS>) => ({ ...EMPTY_FILTERS, ...changes })

  it('matches everything when no filter is set', () => {
    expect([bolt, helix, delver, forest].every((c) => matchesFilters(c, EMPTY_FILTERS))).toBe(true)
  })

  it('needs every name word, ignoring case and accents', () => {
    expect(matchesFilters(bolt, filters({ name: 'BOLT lightning' }))).toBe(true)
    expect(matchesFilters(helix, filters({ name: 'lightning bolt' }))).toBe(false)
    expect(matchesFilters(card({ name: 'Lim-Dûl the Necromancer' }), filters({ name: 'lim-dul' }))).toBe(true)
  })

  it('matches rules text as one phrase', () => {
    expect(matchesFilters(bolt, filters({ text: '3 damage' }))).toBe(true)
    expect(matchesFilters(bolt, filters({ text: 'damage 3' }))).toBe(false)
  })

  it('matches type words on either face', () => {
    expect(matchesFilters(delver, filters({ type: 'insect' }))).toBe(true)
    expect(matchesFilters(forest, filters({ type: 'basic land' }))).toBe(true)
    expect(matchesFilters(bolt, filters({ type: 'creature' }))).toBe(false)
  })

  it('matches the set code', () => {
    expect(matchesFilters(helix, filters({ set: 'RAV' }))).toBe(true)
    expect(matchesFilters(bolt, filters({ set: 'rav' }))).toBe(false)
  })

  it('means "has at least these colors" by default', () => {
    expect(matchesFilters(helix, filters({ colors: ['R'] }))).toBe(true)
    expect(matchesFilters(bolt, filters({ colors: ['R', 'W'] }))).toBe(false)
  })

  it('means "exactly these colors" with exact', () => {
    expect(matchesFilters(bolt, filters({ colors: ['R'], exact: true }))).toBe(true)
    expect(matchesFilters(helix, filters({ colors: ['R'], exact: true }))).toBe(false)
    expect(matchesFilters(helix, filters({ colors: ['W', 'R'], exact: true }))).toBe(true)
  })

  it('treats colorless as no colors, lands included', () => {
    expect(matchesFilters(forest, filters({ colors: ['C'] }))).toBe(true)
    expect(matchesFilters(bolt, filters({ colors: ['C'] }))).toBe(false)
  })
})
