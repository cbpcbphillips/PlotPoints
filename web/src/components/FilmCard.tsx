import { Link } from 'react-router-dom'
import { useProfile } from '../lib/profile'
import { reasonFor } from '../lib/reason'
import type { Result } from '../lib/types'
import { FilmLink, PosterLink } from './FilmLink'
import { Poster } from './Poster'

/** One recommendation in a reel: poster, title, year and the reason it is there. */
export function FilmCard({ r }: { r: Result }) {
  const { profile } = useProfile()
  const reason = reasonFor(r, new Map(profile?.films.map((f) => [f.tmdb_id, f.rating])))
  return (
    <figure className="fc m-0">
      <div className="pw">
        <PosterLink id={r.tmdb_id}>
          <Poster id={r.tmdb_id} title={r.title} path={r.poster_path} />
        </PosterLink>
      </div>
      <figcaption>
        <b>
          <FilmLink id={r.tmdb_id}>{r.title}</FilmLink>
        </b>
        <small>{r.year}</small>
        {reason && <small className="line-clamp-2">{reason}</small>}
        {r.bundle && (
          <small>
            <Link to="/franchises" className="inline-block py-0.5 text-inherit underline">
              +{r.bundle.more} more {r.bundle.franchise}
            </Link>
          </small>
        )}
      </figcaption>
    </figure>
  )
}
