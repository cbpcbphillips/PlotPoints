import { describe, expect, it, vi } from 'vitest'
import {
  fromFeed,
  fromMatch,
  mergeMissing,
  replaceStoredCopy,
  returnPath,
  stillMissing,
} from './importing'
import type { MatchResponse } from './types'

const response: MatchResponse = {
  films: [{ tmdb_id: 1, media_type: 'movie', rating: 4, rewatch: false, title: 'In', year: 2000 }],
  missing: [
    {
      tmdb_id: 9,
      media_type: 'movie',
      rating: 5,
      rewatch: false,
      title: 'Golden Boy',
      year: 1995,
      tmdb_title: 'Golden Boy',
      tmdb_year: 1996,
      votes: 5,
    },
  ],
  tv: [{ title: 'Baby Reindeer', year: 2024 }],
  unmatched: [{ title: 'Nothing', year: 1999 }],
  ambiguous: 0,
  lookups_skipped: 0,
}

describe('importing', () => {
  it('keeps missing films with ids so they count once the catalog has them', () => {
    const out = fromMatch(response)
    expect(out.films.map((f) => f.tmdb_id)).toEqual([1, 9])
    expect(out.missing.map((m) => m.reason)).toEqual(['not_in_catalog', 'tv', 'not_found'])
  })

  it('treats RSS films outside the catalog as missing', () => {
    const out = fromFeed([
      { tmdb_id: 1, media_type: 'movie', rating: 4, rewatch: false, title: 'A', year: 2000, in_catalog: true },
      { tmdb_id: 2, media_type: 'movie', rating: 5, rewatch: false, title: 'B', year: 1980, in_catalog: false },
    ])
    expect(out.films).toHaveLength(2)
    expect(out.missing).toEqual([{ title: 'B', year: 1980, reason: 'not_in_catalog', tmdb_id: 2 }])
  })

  it('merges lists one entry per film and drops films a later snapshot added', () => {
    const merged = mergeMissing(fromMatch(response).missing, fromMatch(response).missing)
    expect(merged).toHaveLength(3)
    expect(stillMissing(merged, [9]).map((m) => m.title)).toEqual(['Golden Boy', 'Baby Reindeer', 'Nothing'])
    expect(stillMissing(merged, []).map((m) => m.title)).toEqual(['Baby Reindeer', 'Nothing'])
  })
})

describe('replaceStoredCopy', () => {
  const store = () => vi.fn(async () => ({ token: 'new' }))

  it('only stores when there is no old token', async () => {
    const remove = vi.fn(async () => {})
    expect(await replaceStoredCopy(undefined, remove, store())).toBe('new')
    expect(remove).not.toHaveBeenCalled()
  })

  it('deletes the old copy before storing the new one', async () => {
    const calls: string[] = []
    const token = await replaceStoredCopy(
      'old',
      async (t) => void calls.push(`delete ${t}`),
      async () => (calls.push('store'), { token: 'new' }),
    )
    expect(token).toBe('new')
    expect(calls).toEqual(['delete old', 'store'])
  })

  it('stores nothing if the delete fails', async () => {
    const save = store()
    const remove = async () => {
      throw new Error('offline')
    }
    await expect(replaceStoredCopy('old', remove, save)).rejects.toThrow('offline')
    expect(save).not.toHaveBeenCalled()
  })
})

describe('returnPath', () => {
  it('takes only internal paths', () => {
    expect(returnPath({ from: '/browse/genre/Drama?era=1990' })).toBe('/browse/genre/Drama?era=1990')
    for (const from of ['https://evil.test', '//evil.test', '/\\evil.test', 5]) {
      expect(returnPath({ from })).toBeUndefined()
    }
    expect(returnPath(null)).toBeUndefined()
  })
})
