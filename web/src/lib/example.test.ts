import { beforeEach, describe, expect, it } from 'vitest'
import { exampleProfile } from './example'
import { write } from './profile'
import { saveList } from './savedLists'
import type { RecommendResponse } from './types'

const page = { results: [] } as unknown as RecommendResponse

beforeEach(() => {
  write(null)
  localStorage.clear()
})

describe('the example list stays in memory', () => {
  it('is never written, with or without "not for me", and nor are its recommendations', () => {
    write(exampleProfile())
    write({ ...exampleProfile(), notForMe: [1] })
    saveList('k', page)
    expect(localStorage.length).toBe(0)
  })

  it('stops applying once a real profile replaces it', () => {
    write(exampleProfile())
    write({ ...exampleProfile(), example: undefined })
    saveList('k', page)
    expect(localStorage.getItem('pp-profile')).not.toBeNull()
    expect(localStorage.getItem('pp-recs')).not.toBeNull()
  })
})
