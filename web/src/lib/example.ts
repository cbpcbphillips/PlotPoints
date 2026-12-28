import type { Profile } from './profile'

// [TMDB id, stars]. A made-up history of well-known films, for trying the site without an account.
const FILMS: [number, number][] = [
  [129, 5], // Spirited Away
  [496243, 5], // Parasite
  [27205, 4.5], // Inception
  [680, 4.5], // Pulp Fiction
  [120467, 4.5], // The Grand Budapest Hotel
  [244786, 5], // Whiplash
  [329865, 4.5], // Arrival
  [76341, 4], // Mad Max: Fury Road
  [419430, 4], // Get Out
  [194, 4], // Amelie
  [155, 4], // The Dark Knight
  [313369, 3], // La La Land
]

/** The example history. `example: true` keeps it in memory only (see write() in profile.tsx). */
export function exampleProfile(): Profile {
  return {
    example: true,
    name: 'Example',
    films: FILMS.map(([tmdb_id, rating]) => ({
      tmdb_id,
      media_type: 'movie',
      rating,
      rewatch: false,
    })),
    source: 'export',
    importedAt: new Date().toISOString(),
    matched: FILMS.length,
    unmatched: 0,
    notForMe: [],
  }
}
