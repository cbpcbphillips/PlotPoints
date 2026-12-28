import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { NeedProfile } from '../components/NeedProfile'
import { PeopleSearch } from '../components/PeopleSearch'
import { Ad, Shell } from '../components/Shell'
import { PageTitle } from '../components/States'
import { api } from '../lib/api'
import { browsePath } from '../lib/browse'
import { useProfile } from '../lib/profile'

const SEARCHES = [
  ['keyword', 'Themes'],
  ['director', 'Directors'],
  ['actor', 'Actors'],
] as const

/** `/browse` : pick a genre or decade, or look up a director or actor. */
export function Browse() {
  const { profile } = useProfile()
  const facets = useQuery({ queryKey: ['facets'], queryFn: api.facets, staleTime: Infinity })
  if (!profile) return <NeedProfile />
  return (
    <Shell title="Browse">
      <PageTitle title="Browse">
        Pick a way in. Every list is still ranked by how close its films are to your taste, and it
        only shows films you have not seen.
      </PageTitle>
      <Ad kind="leaderboard" />

      <div className="panel mt-4 grid gap-6 md:grid-cols-3">
        {SEARCHES.map(([kind, label]) => (
          <PeopleSearch
            key={kind}
            kind={kind}
            label={label}
            idleCount={6}
            className="min-w-0"
            hrefFor={(n) => browsePath(kind, n)}
          />
        ))}
      </div>

      <section aria-labelledby="by-genre">
        <h2 id="by-genre" className="sec">
          Genres
        </h2>
        <div className="chips big">
          {facets.data?.genres.map((g) => (
            <Link key={g.name} to={browsePath('genre', g.name)} className="chip">
              {g.name} <small className="text-muted">{g.count.toLocaleString()}</small>
            </Link>
          ))}
          {facets.isPending && <span className="text-muted">Loading…</span>}
          {facets.isError && <span role="alert">Could not load the genres.</span>}
        </div>
      </section>

      <section aria-labelledby="by-era">
        <h2 id="by-era" className="sec">
          Decades
        </h2>
        <div className="chips big">
          {facets.data?.decades.map((d) => (
            <Link key={d.decade} to={browsePath('era', d.decade)} className="chip">
              {d.decade}s <small className="text-muted">{d.count.toLocaleString()}</small>
            </Link>
          ))}
        </div>
      </section>
      <Ad kind="infeed" />
    </Shell>
  )
}
