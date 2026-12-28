import { describe, expect, it } from 'vitest'
import { reasonFor } from './reason'

const result = (...titles: string[]) => ({
  members: [
    { member: 'me', match: 60, because: titles.map((title, i) => ({ title, tmdb_id: i, match: 60 })) },
  ],
})

describe('reasonFor', () => {
  it('says loved only for a rating of 4 or more, taking the closest such film', () => {
    const ratings = new Map([
      [0, 3.5],
      [1, 4],
      [2, 5],
    ])
    expect(reasonFor(result('A', 'B', 'C'), ratings)).toBe('Because you loved B')
  })

  it('otherwise states the rating, or nothing about it', () => {
    expect(reasonFor(result('A'), new Map([[0, 3.5]]))).toBe('Close to A, which you rated 3.5')
    expect(reasonFor(result('A'), new Map([[0, null]]))).toBe('Close to A')
    expect(reasonFor(result('A'), new Map())).toBe('Close to A')
  })

  it('has nothing to say without a reason', () => {
    expect(reasonFor(result(), new Map())).toBeNull()
    expect(reasonFor({ members: [] }, new Map())).toBeNull()
  })
})
