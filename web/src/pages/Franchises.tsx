import { useQuery } from '@tanstack/react-query'
import { Fragment, useEffect, useRef, useState } from 'react'
import { FilmLink, PosterLink } from '../components/FilmLink'
import { NeedProfile } from '../components/NeedProfile'
import { Poster } from '../components/Poster'
import { Ad, Shell } from '../components/Shell'
import { Stars } from '../components/Signals'
import { ErrorNote, Loading } from '../components/States'
import { api } from '../lib/api'
import { effectiveFilms, useProfile, type Profile } from '../lib/profile'
import type { FranchiseGroup } from '../lib/types'

/** One film on a shelf: either a recommendation (unseen) or one the person has already seen. */
interface Entry {
  id: number
  key: string
  title: string
  year: number | null
  seen: boolean
  rating: number | null
  match: number | null
  score: number | null
  poster: string | null
  best: boolean
}

type Show = 'all' | 'unseen' | 'seen'
type Order = 'year' | 'score'

export function entriesOf(f: FranchiseGroup): Entry[] {
  const unseen: Entry[] = [f.best, ...f.others].map((r, i) => ({
    id: r.tmdb_id,
    key: r.media_key,
    title: r.title,
    year: r.year,
    seen: false,
    rating: null,
    match: r.match,
    score: r.score,
    poster: r.poster_path,
    best: i === 0,
  }))
  const seen: Entry[] = f.seen.map((s) => ({
    id: s.tmdb_id,
    key: s.media_key,
    title: s.title,
    year: s.year,
    seen: true,
    rating: s.rating,
    match: null,
    score: null,
    poster: s.poster_path,
    best: false,
  }))
  return [...unseen, ...seen]
}

/** Release order, or by ranking score with unseen films first and seen films by your rating. */
export function sortEntries(list: Entry[], order: Order): Entry[] {
  const byYear = (a: Entry, b: Entry) => (a.year ?? 0) - (b.year ?? 0) || a.title.localeCompare(b.title)
  if (order === 'year') return [...list].sort(byYear)
  return [...list].sort(
    (a, b) =>
      (b.score ?? -Infinity) - (a.score ?? -Infinity) ||
      (b.rating ?? 0) - (a.rating ?? 0) ||
      byYear(a, b),
  )
}

function Shelf({ f, show, order }: { f: FranchiseGroup; show: Show; order: Order }) {
  const all = entriesOf(f)
  const years = all.map((e) => e.year).filter((y): y is number => y != null)
  const span = years.length ? `${Math.min(...years)}–${Math.max(...years)}` : ''
  const seenCount = all.filter((e) => e.seen).length
  const shown = sortEntries(all, order).filter(
    (e) => show === 'all' || (show === 'seen') === e.seen,
  )
  const strip = useRef<HTMLDivElement>(null)
  // Bring the best match into its own strip. scrollLeft, not scrollIntoView, so the page and the
  // keyboard focus stay where they are.
  useEffect(() => {
    const row = strip.current
    const card = row?.querySelector<HTMLElement>('.best')
    if (row && card) row.scrollLeft = card.offsetLeft - (row.clientWidth - card.offsetWidth) / 2
  }, [show, order])
  if (shown.length === 0) return null
  const best = f.best
  const byYear = sortEntries(all, 'year')

  return (
    <article className="panel shelf">
      <div className="feat">
        <h2>
          {f.franchise}
          <small>
            {all.length} films · {span}
          </small>
        </h2>
        <div className="prog">
          <div
            className="segs"
            role="img"
            aria-label={`${seenCount} of ${all.length} seen`}
          >
            {byYear.map((e) => (
              <i key={e.key} className={e.best ? 'best' : e.seen ? 'seen' : ''} />
            ))}
          </div>
          <span>
            <b>
              {seenCount} of {all.length}
            </b>{' '}
            seen · {all.length - seenCount} to go
          </span>
        </div>
        <div>
          <PosterLink id={best.tmdb_id}>
            <Poster id={best.tmdb_id} title={best.title} path={best.poster_path} />
          </PosterLink>
        </div>
        <div className="bm">
          <span className="label">Best unseen match</span>
          <b>
            <FilmLink id={best.tmdb_id}>{best.title}</FilmLink>
          </b>
          <span className="text-sm text-muted">{best.year}</span>
        </div>
      </div>
      <div className="strip">
        <div className="row" ref={strip}>
          {shown.map((e) => (
            <figure key={e.key} className={`fc m-0${e.best ? ' best' : ''}${e.seen ? ' seen' : ''}`}>
              <div className="pw">
                {e.best && <span className="ptag">Best</span>}
                <PosterLink id={e.id}>
                  <Poster id={e.id} title={e.title} path={e.poster} small />
                </PosterLink>
              </div>
              <figcaption>
                <b>
                  <FilmLink id={e.id}>{e.title}</FilmLink>
                </b>
                <small>{e.year}</small>
                {!e.seen ? (
                  <small>{e.match}% match</small>
                ) : e.rating ? (
                  <div className="mine">
                    <Stars rating={e.rating} />
                  </div>
                ) : (
                  <small>Seen, not rated</small>
                )}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </article>
  )
}

export function Franchises() {
  const { profile } = useProfile()
  if (!profile) return <NeedProfile />
  return <FranchisesFor profile={profile} />
}

const SHOWS: [Show, string][] = [
  ['all', 'All films'],
  ['unseen', 'Unseen only'],
  ['seen', 'Seen only'],
]
const ORDERS: [Order, string][] = [
  ['year', 'Release'],
  ['score', 'Ranked for you'],
]

function FranchisesFor({ profile }: { profile: Profile }) {
  const [show, setShow] = useState<Show>('all')
  const [order, setOrder] = useState<Order>('year')
  const q = useQuery({
    queryKey: ['franchises', profile.importedAt, profile.matched, profile.notForMe.join(',')],
    queryFn: () =>
      api.franchises({ members: [{ name: profile.name, films: effectiveFilms(profile) }] }),
  })

  return (
    <Shell title="Franchises">
      <section className="pagehead">
        <h1>Franchises</h1>
      </section>
      <Ad kind="leaderboard" />
      {q.isPending && <Loading what="your franchises" />}
      {q.isError && <ErrorNote error={q.error} retry={() => q.refetch()} />}
      {q.data && (
        <>
          <div className="tools">
            <span className="flex flex-wrap items-center gap-2">
              <span className="label">Show</span>
              {SHOWS.map(([v, label]) => (
                <button
                  key={v}
                  type="button"
                  className={`chip${show === v ? ' sel' : ''}`}
                  aria-pressed={show === v}
                  onClick={() => setShow(v)}
                >
                  {label}
                </button>
              ))}
            </span>
            <span className="flex flex-wrap items-center gap-2">
              <span className="label">Order</span>
              {ORDERS.map(([v, label]) => (
                <button
                  key={v}
                  type="button"
                  className={`chip${order === v ? ' sel' : ''}`}
                  aria-pressed={order === v}
                  onClick={() => setOrder(v)}
                >
                  {label}
                </button>
              ))}
            </span>
          </div>
          {q.data.franchises.map((f, i) => (
            <Fragment key={f.franchise}>
              <Shelf f={f} show={show} order={order} />
              {i === 0 && <Ad kind="infeed" />}
            </Fragment>
          ))}
          {q.data.franchises.length === 0 && (
            <p className="empty">None of your top matches belong to a franchise yet.</p>
          )}
        </>
      )}
    </Shell>
  )
}
