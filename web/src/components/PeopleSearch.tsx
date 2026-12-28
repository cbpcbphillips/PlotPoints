import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'

/**
 * A search box over directors, billed actors or themes, with the biggest showing before you type.
 * `hrefFor` decides where a name leads, so the same box serves the Browse page (open that one)
 * and a filtered list (add or take off that filter); `isSelected` marks the ones already on.
 */
export function PeopleSearch({
  kind,
  label,
  hrefFor,
  isSelected,
  headingLevel = 2,
  className = '',
  idleCount = 18,
}: {
  kind: 'director' | 'actor' | 'keyword'
  label: string
  hrefFor: (name: string) => string
  isSelected?: (name: string) => boolean
  headingLevel?: 2 | 3
  className?: string
  /** How many names show before anything is typed. */
  idleCount?: number
}) {
  const [text, setText] = useState('')
  const [q, setQ] = useState('')
  useEffect(() => {
    const t = window.setTimeout(() => setQ(text.trim()), 250)
    return () => window.clearTimeout(t)
  }, [text])
  const names = useQuery({
    queryKey: ['names', kind, q, idleCount],
    queryFn: async () => {
      const limit = q ? 18 : idleCount
      return kind === 'keyword'
        ? (await api.keywords(q, limit)).keywords
        : (await api.people(kind, q, limit)).people
    },
    staleTime: 5 * 60_000,
    placeholderData: (prev) => prev,
  })
  const id = `find-${kind}`
  const Heading = headingLevel === 2 ? 'h2' : 'h3'
  const none = kind === 'keyword' ? 'No theme like that.' : 'Nobody by that name.'
  const idle = kind === 'keyword' ? 'Most common themes' : 'Most films in the catalog'
  return (
    <section aria-labelledby={`${id}-h`} className={className}>
      <Heading id={`${id}-h`} className="m-0 font-title text-xl font-bold">
        {label}
      </Heading>
      <label htmlFor={id} className="sr-only">
        {label}: search by name
      </label>
      <input
        id={id}
        type="search"
        value={text}
        onChange={(e) => setText(e.target.value)}
        autoComplete="off"
        spellCheck={false}
        placeholder="Search by name"
        className="mt-2 min-h-11 w-full min-w-0 max-w-md rounded-lg border-[1.5px] border-field bg-bg px-4 text-base text-ink"
      />
      <p className="m-0 mt-3 text-sm text-muted" role="status">
        {q ? `Matches for "${q}"` : idle}
        {names.isFetching ? '…' : ''}
      </p>
      <div className="chips mt-2">
        {names.data?.map((p) => (
          <Link
            key={p.name}
            to={hrefFor(p.name)}
            className={`chip${isSelected?.(p.name) ? ' sel' : ''}`}
            aria-current={isSelected?.(p.name) ? 'true' : undefined}
          >
            {p.name}
          </Link>
        ))}
        {names.data && names.data.length === 0 && <span className="text-muted">{none}</span>}
      </div>
    </section>
  )
}
