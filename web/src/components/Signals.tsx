import { Link } from 'react-router-dom'
import type { Result } from '../lib/types'

/** Letterboxd half-star rating as filled stars, a half glyph, and dimmed empties. */
export function Stars({ rating }: { rating: number }) {
  const full = Math.floor(rating)
  const half = rating - full >= 0.5
  return (
    <span className="stars" role="img" aria-label={`${rating} out of 5`}>
      {'★'.repeat(full)}
      {half && '½'}
      {Array.from({ length: 5 - full - (half ? 1 : 0) }, (_, i) => (
        <span key={i} className="off">
          ★
        </span>
      ))}
    </span>
  )
}

/** The numbers behind one pick, closed until asked for. */
export function ScoreDetails({ r }: { r: Result }) {
  const because = r.members[0]?.because ?? []
  const rows: [string, string, string][] = [
    [
      'Score',
      r.score.toFixed(1),
      'What the list is ordered by; it is not a percentage, and the best picks sit around 2 to 4.',
    ],
    ['Match', `${r.match}%`, 'Average similarity to the films that explain this pick.'],
  ]
  if (r.novelty != null) {
    rows.push([
      'Novelty',
      String(r.novelty),
      '100 minus the similarity to the closest of those films, so higher is further from them.',
    ])
  }
  if (r.tmdb_rating != null) {
    rows.push(['TMDB rating', r.tmdb_rating.toFixed(1), 'The public rating on TMDB, out of 10.'])
  }
  return (
    <details className="scored">
      <summary>How this was scored</summary>
      <dl>
        {rows.map(([name, value, what]) => (
          <div key={name}>
            <dt>
              {name} <b>{value}</b>
            </dt>
            <dd>{what}</dd>
          </div>
        ))}
        {because.map((b) => (
          <div key={b.tmdb_id}>
            <dt>
              {b.title} <b>{b.match}%</b>
            </dt>
            <dd>How similar this film is to it.</dd>
          </div>
        ))}
      </dl>
      <p>
        <Link to="/about">More about these numbers</Link>
      </p>
    </details>
  )
}
