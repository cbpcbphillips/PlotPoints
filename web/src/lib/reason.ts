import type { Because, Result } from './types'

type Ratings = Map<number, number | null>

/** "Loved" is a claim about the visitor, so it needs their own rating to back it. */
const LOVED = 4

/** The explaining films the visitor rated 4 or more, closest first. */
export function lovedFilms(result: Pick<Result, 'members'>, ratings: Ratings): Because[] {
  return (result.members[0]?.because ?? []).filter((b) => (ratings.get(b.tmdb_id) ?? 0) >= LOVED)
}

/** One true line about why a film is listed, or null when the server gave no reason. */
export function reasonFor(result: Pick<Result, 'members'>, ratings: Ratings): string | null {
  const closest = result.members[0]?.because[0]
  if (!closest) return null
  const loved = lovedFilms(result, ratings)[0]
  if (loved) return `Because you loved ${loved.title}`
  const rating = ratings.get(closest.tmdb_id)
  return rating != null
    ? `Close to ${closest.title}, which you rated ${rating}`
    : `Close to ${closest.title}`
}
