import { describe, expect, it } from 'vitest'
import { pageItems } from './pages.ts'

describe('pageItems', () => {
  it('shows every page when there are seven or fewer', () => {
    expect(pageItems(1, 1)).toEqual([1])
    expect(pageItems(2, 5)).toEqual([1, 2, 3, 4, 5])
  })

  it('shows the first few pages and the last near the start', () => {
    expect(pageItems(1, 27)).toEqual([1, 2, 3, 4, 'gap', 27])
  })

  it('shows the pages around the current one in the middle', () => {
    expect(pageItems(10, 27)).toEqual([1, 'gap', 9, 10, 11, 'gap', 27])
  })

  it('shows the first and the last few pages near the end', () => {
    expect(pageItems(27, 27)).toEqual([1, 'gap', 24, 25, 26, 27])
  })

  it('shows a single hidden page instead of a gap', () => {
    expect(pageItems(4, 27)).toEqual([1, 2, 3, 4, 5, 'gap', 27])
  })
})
