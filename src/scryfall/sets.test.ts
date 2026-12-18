import { describe, expect, it } from 'vitest'
import { cachedSets, cacheSets, localToday, matchSets, toSetList, type MtgSet } from './sets.ts'

const raw = (code: string, name: string, released_at: string, set_type = 'expansion', digital = false) => ({
  code,
  name,
  released_at,
  set_type,
  digital,
  icon_svg_uri: `https://svgs.scryfall.io/sets/${code}.svg`,
})

describe('toSetList', () => {
  it('keeps released paper sets people build from, newest first', () => {
    const sets = toSetList(
      [
        raw('m10', 'Magic 2010', '2009-07-17', 'core'),
        raw('dsk', 'Duskmourn: House of Horror', '2024-09-27'),
        raw('tdsk', 'Duskmourn Tokens', '2024-09-27', 'token'),
        raw('ydsk', 'Alchemy: Duskmourn', '2024-11-12', 'alchemy', true),
        raw('nau', 'Nauctis: The Sunken Realm', '2027-02-05'),
      ],
      '2026-12-17',
    )
    expect(sets.map((set) => set.code)).toEqual(['dsk', 'm10'])
  })
})

describe('matchSets', () => {
  const sets: MtgSet[] = [
    { code: 'dsk', name: 'Duskmourn: House of Horror', releasedAt: '2024-09-27', iconUrl: '' },
    { code: 'mh3', name: 'Modern Horizons 3', releasedAt: '2024-06-14', iconUrl: '' },
    { code: 'm10', name: 'Magic 2010', releasedAt: '2009-07-17', iconUrl: '' },
    { code: 'mmq', name: 'Mercadian Masques', releasedAt: '1999-10-04', iconUrl: '' },
  ]
  const codes = (typed: string) => matchSets(sets, typed).map((set) => set.code)

  it('returns everything when nothing is typed', () => {
    expect(codes('  ')).toHaveLength(4)
  })

  it('puts an exact code first', () => {
    expect(codes('m10')).toEqual(['m10'])
  })

  it('ranks names that start with the text above names that contain it', () => {
    expect(codes('hor')).toEqual(['dsk', 'mh3'])
    expect(codes('mag')).toEqual(['m10'])
    expect(codes('m')).toEqual(['mh3', 'm10', 'mmq', 'dsk'])
  })

  it('ignores case and accents', () => {
    expect(codes('DÛSK')).toEqual(['dsk'])
  })
})

describe('set list cache', () => {
  function memoryStorage() {
    const data = new Map<string, string>()
    return { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => void data.set(key, value) }
  }
  const sets: MtgSet[] = [{ code: 'm10', name: 'Magic 2010', releasedAt: '2009-07-17', iconUrl: '' }]

  it('returns saved sets for a day, then nothing', () => {
    const storage = memoryStorage()
    cacheSets(storage, sets, 1_000)
    expect(cachedSets(storage, 1_000 + 60_000)).toEqual(sets)
    expect(cachedSets(storage, 1_000 + 25 * 60 * 60 * 1000)).toBeNull()
  })

  it('ignores unreadable data', () => {
    expect(cachedSets({ getItem: () => '{oops', setItem: () => {} }, 0)).toBeNull()
  })
})

describe('localToday', () => {
  it('uses the local date, not UTC', () => {
    expect(localToday(new Date(2026, 11, 17, 23, 30))).toBe('2026-12-17')
  })
})
