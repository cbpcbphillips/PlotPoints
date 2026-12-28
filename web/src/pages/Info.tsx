import { useQuery } from '@tanstack/react-query'
import { useEffect, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { Shell, TmdbMark } from '../components/Shell'
import { PageTitle } from '../components/States'
import { api } from '../lib/api'
import { ANALYTICS_ON, FEEDBACK_URL } from '../lib/env'
import { prettyDate } from '../lib/format'
import { useProfile } from '../lib/profile'

function Block({ title, id, children }: { title: string; id?: string; children: ReactNode }) {
  return (
    <section id={id} className="border-t border-line py-10">
      <h2 className="sec mb-3 mt-0">{title}</h2>
      <div className="flex max-w-[44em] flex-col gap-3 text-base text-muted">
        {children}
      </div>
    </section>
  )
}

export function About() {
  const meta = useQuery({ queryKey: ['meta'], queryFn: api.meta, staleTime: Infinity })
  return (
    <Shell title="About and credits" ads={false}>
      <PageTitle title="About and credits">
        A film recommender built to learn how recommendation systems work, end to end.
      </PageTitle>

      <Block title="How it works">
        <p className="m-0">
          Every film in the catalog is turned into a vector of numbers by an embedding model, from
          its cast, director, genres, keywords and plot. Films that are alike land close together.
          Your ratings pick out the films you loved, and each film you have not seen is scored by
          how close it sits to them.
        </p>
        <p className="m-0">
          The catalog holds {meta.data ? meta.data.titles.toLocaleString() : 'over 20,000'} films.
          Only films with at least 100 votes on TMDB are recommended, films shorter than an hour are
          left out, and a film is nudged down if its TMDB rating is below the standard of the films
          you like.
        </p>
      </Block>

      <Block title="What the numbers mean">
        <p className="m-0">
          Film lists give the reason for a pick instead of these numbers. You will find them under
          &ldquo;How this was scored&rdquo; on For you and Streaming. Match also appears on
          Franchises and film pages, and the TMDB rating on film pages.
        </p>
        <p className="m-0">
          <b>Score</b> is what the list is ordered by. Each film you rated highly is compared with
          every candidate, corrected for films that are close to everything, and weighted by how
          much you liked it. It is not a percentage: the best picks sit around 2 to 4.
        </p>
        <p className="m-0">
          <b>Match</b> is the cosine similarity between a recommendation and the films that explain
          it, averaged and shown as a percentage. 100% would be a film identical to the ones you
          rated highly; unrelated films sit around 30%, so 60% is a strong match. Because the
          list is ordered by score, match is not strictly decreasing down it, and that is expected.
        </p>
        <p className="m-0">
          <b>Novelty</b> is 100 minus the similarity to the single film that explains a pick best,
          so a higher number means the pick is further from anything you have already rated.{' '}
          <b>TMDB</b> is the film&rsquo;s public rating out of 10.
        </p>
      </Block>

      <Block title="Credits">
        <p className="m-0">
          <TmdbMark className="mb-2 h-5 w-auto" />
        </p>
        <p className="m-0">
          This product uses the TMDB API but is not endorsed or certified by TMDB. Film metadata,
          images and ratings come from{' '}
          <a
            href="https://www.themoviedb.org"
            target="_blank"
            rel="noreferrer"
            className="underline"
          >
            The Movie Database
          </a>
          .
        </p>
        <p className="m-0">
          Streaming availability comes from{' '}
          <a
            href="https://www.justwatch.com"
            target="_blank"
            rel="noreferrer"
            className="underline"
          >
            JustWatch
          </a>
          , for the United States only
          {meta.data && `, as of ${prettyDate(meta.data.providers_as_of)}`}. It changes often; check
          the service before you plan an evening around it.
        </p>
        <p className="m-0">
          Letterboxd is a trademark of its owner. PlotPoints is not affiliated with Letterboxd.
        </p>
      </Block>
    </Shell>
  )
}

export function Privacy() {
  const { profile, setProfile } = useProfile()
  const { hash } = useLocation()
  const [token, setToken] = useState('')
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' })
  }, [hash])

  async function remove(t: string) {
    setBusy(true)
    setStatus(null)
    try {
      await api.deleteData(t.trim())
      if (profile?.deletionToken === t.trim()) {
        setProfile({ ...profile, consentedAt: undefined, deletionToken: undefined })
      }
      setToken('')
      setStatus({
        ok: true,
        text: 'Done. Your stored ratings will be removed the next time the pipeline runs.',
      })
    } catch (err) {
      setStatus({
        ok: false,
        text: err instanceof Error ? err.message : 'That did not go through.',
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Shell title="Privacy" ads={false}>
      <PageTitle title="Privacy" />
      <Block title="What stays on your device">
        <p className="m-0">
          PlotPoints has no accounts. Your Letterboxd export is read in your browser and the file
          itself is not uploaded. Your films and ratings are kept in this browser&rsquo;s storage so
          your list is still here next visit.
        </p>
      </Block>
      <Block title="What is sent, and what is saved without asking">
        <p className="m-0">
          To match an export, each film&rsquo;s title, year, rating and whether it was a rewatch are
          sent to the server. For titles it cannot match, the server asks TMDB, sending the title
          and year and nothing else about you. If you import by username, the username is sent and
          the server reads that public Letterboxd feed. To make recommendations, the films you have
          seen and their ratings are sent to the server and used to compute your list. None of those
          ratings are saved unless you tick the box described below.
        </p>
        <p className="m-0">
          On every import, whether or not you tick the box, the server saves the TMDB ids of films
          the catalog lacks, so they can be added later. No rating, name or username is saved with
          them.
        </p>
        <p className="m-0">
          Posters and backdrops load straight from TMDB&rsquo;s image server, which sees your
          internet address, as any image host does.
        </p>
      </Block>
      <Block title="What the server logs">
        <p className="m-0">
          For each request the server notes the kind of page asked for, whether it worked and how
          long it took, and for a few actions an anonymous count: that a list was made for one or
          several people, which kinds of filter were used, a rough size for a history (for example
          &ldquo;15 to 49 films&rdquo;), and that an import, a kept copy or a deletion happened. It
          never logs film titles or ids, ratings, names, usernames, deletion tokens or addresses, so
          the log cannot say who did anything. It is used to see whether PlotPoints is useful and
          whether it is running well.
        </p>
        <p className="m-0">
          The company that hosts the server (Google Cloud) also keeps its own standard record of
          each request for about 30 days, as any web host does. It includes the address that was
          asked for, so a film page&rsquo;s number appears in it. PlotPoints does not use that
          record for anything beyond fixing faults.
        </p>
      </Block>
      {ANALYTICS_ON && (
        <Block title="Visit counts">
          <p className="m-0">
            Visits are counted with Cloudflare Web Analytics. It sets no cookies and does not follow
            you from site to site; it sees which page was opened, the country and the kind of
            device, not who you are.
          </p>
        </Block>
      )}
      {FEEDBACK_URL && (
        <Block title="Feedback">
          <p className="m-0">
            The feedback form is hosted by Google Forms. It keeps only what you type into it. It
            does not ask you to sign in, and an email address is stored only if you choose to
            leave one so you can get a reply. It is not linked to your films or ratings.
          </p>
        </Block>
      )}
      <Block title="Watching together">
        <p className="m-0">
          If you add other people to a group, their films and ratings are kept in this browser too,
          next to yours, and sent to the server to match their import and rank the group&rsquo;s
          list. Their ratings are not saved on the server; the ids of films the catalog lacks are,
          as for any import. The box on the import form covers only your own history. Only add
          people who are happy for you to use their ratings; you can remove them, or everyone, at
          any time from the Together page.
        </p>
      </Block>
      <Block title="What is stored if you tick the box">
        <p className="m-0">
          When you import, you can tick a box to let PlotPoints keep a copy of your film list, to
          improve the project. It starts unticked. If you tick it, PlotPoints keeps each
          film&rsquo;s TMDB id and type, your rating and whether it was a rewatch, plus the date and
          whether it came from an export or a username. Your Letterboxd username and your name are
          not sent with the copy. Your reviews, tags and the file itself are never sent.
        </p>
        <p className="m-0">
          If you add more history with the box ticked, the new copy replaces the earlier one, which
          is removed the next time the pipeline runs. With the box unticked, the earlier copy stays
          as it was.
        </p>
        <p className="m-0">
          Keeping a copy gives you a deletion token, kept in this browser. It is the only way to
          delete what was stored, because there is no account to sign in to. If you clear this
          browser&rsquo;s data without deleting the copy or saving the token first, the copy can no
          longer be removed.
        </p>
      </Block>
      <Block title="Delete my data" id="delete">
        {profile?.deletionToken ? (
          <div className="flex flex-wrap items-center gap-4">
            <p className="m-0 flex-[1_1_320px]">
              You agreed to keep your ratings on {prettyDate(profile.consentedAt ?? '')}.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() => remove(profile.deletionToken!)}
              className="btn primary lg"
            >
              Delete my stored ratings
            </button>
            <p className="m-0 basis-full">
              Your deletion token is below. Save it if you may clear this browser&rsquo;s data.
              <code className="mt-2 block select-all break-all rounded-lg bg-surface px-3 py-2 text-ink">
                {profile.deletionToken}
              </code>
            </p>
          </div>
        ) : (
          <p className="m-0">
            This browser has no deletion token, so it does not know of a stored copy. If you saved a
            token, use it here:
          </p>
        )}
        <form
          className="flex flex-wrap gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            if (token.trim()) void remove(token)
          }}
        >
          <label htmlFor="del-token" className="w-full text-base font-bold">
            Deletion token
          </label>
          <input
            id="del-token"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Deletion token"
            autoComplete="off"
            spellCheck={false}
            className="min-h-12 min-w-0 flex-[1_1_280px] rounded-lg border-[1.5px] border-field bg-bg px-4 text-base text-ink"
          />
          <button
            type="submit"
            disabled={busy || !token.trim()}
            className="btn secondary lg"
          >
            Delete with token
          </button>
        </form>
        {status && (
          <p role="status" className={`m-0 ${status.ok ? '' : 'text-ink'}`}>
            {status.text}
          </p>
        )}
      </Block>
    </Shell>
  )
}
