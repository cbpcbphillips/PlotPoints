import { useCallback, useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ImportForm } from '../components/ImportForm'
import { NeedProfile } from '../components/NeedProfile'
import { Poster } from '../components/Poster'
import { TasteProfile } from '../components/TasteProfile'
import { Shell } from '../components/Shell'
import { PageTitle } from '../components/States'
import { api } from '../lib/api'
import { exampleProfile } from '../lib/example'
import { prettyDate } from '../lib/format'
import { returnPath } from '../lib/importing'
import { useProfile, type Profile } from '../lib/profile'

// A real result, not an invented one: the top row of POST /recommend (bundle: true) for exactly the
// films in lib/example.ts, with the reason reasonFor() gives it. Redo both if that list changes.
const SAMPLE = {
  id: 290098,
  title: 'The Handmaiden',
  year: 2016,
  poster: '/dLlH4aNHdnmf62umnInL8xPlPzw.jpg',
  reason: 'Because you loved Parasite',
}

/** `/` : the first visit. No navigation, one job. Returning visitors skip straight to their list. */
export function Landing() {
  const { profile, setProfile } = useProfile()
  const from = returnPath(useLocation().state)
  // also where a first import lands if the profile re-renders this page before the form navigates
  if (profile) return <Navigate to={from ?? '/for-you'} replace />
  return (
    <Shell nav={false} ads={false}>
      <div className="mx-auto grid max-w-[1000px] grid-cols-1 gap-10 pt-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-16 lg:pt-10">
        <div className="flex min-w-0 flex-col gap-4">
          {from && (
            <p role="status" className="m-0 font-bold">
              That page needs your film history first.
            </p>
          )}
          <h1 className="m-0 text-balance font-title text-2xl font-bold leading-tight sm:text-4xl">
            Films you haven&rsquo;t seen, ranked by the ones you love
          </h1>
          <p className="m-0 text-base text-muted">
            PlotPoints compares your Letterboxd ratings with over 20,000 films.
          </p>
          <ImportForm />
          <p className="m-0 text-sm text-muted">
            To export: in Letterboxd, open Settings, then Import &amp; Export, then Export Your
            Data.
          </p>
        </div>
        <aside aria-labelledby="sample-h" className="flex flex-col items-center gap-3 text-center">
          <h2 id="sample-h" className="label m-0">
            An example, not your list
          </h2>
          <div className="w-full max-w-[240px]">
            <Poster id={SAMPLE.id} title={SAMPLE.title} path={SAMPLE.poster} />
          </div>
          <p className="m-0 font-title text-xl font-bold">
            {SAMPLE.title} <span className="font-sans text-sm font-normal text-muted">{SAMPLE.year}</span>
          </p>
          <p className="m-0 text-xl">{SAMPLE.reason}</p>
          <button type="button" className="btn secondary" onClick={() => setProfile(exampleProfile())}>
            See an example list
          </button>
        </aside>
      </div>
    </Shell>
  )
}

/** `/import` : what is loaded, adding to it, and the data controls. */
export function ImportReturning() {
  const { profile } = useProfile()
  const [leaving, setLeaving] = useState(false)
  // switching on purpose is not a dead end, so it carries no "needs your film history" state
  if (!profile) return leaving ? <Navigate to="/" replace /> : <NeedProfile />
  // the example is not "your" history: there is nothing to add to, store or delete
  if (profile.example) {
    return (
      <Shell title="Your history" ads={false}>
        <PageTitle title="Your history">Bring your own Letterboxd history.</PageTitle>
        <div className="panel mt-4 max-w-xl">
          <ImportForm />
        </div>
      </Shell>
    )
  }
  return <History profile={profile} onLeave={() => setLeaving(true)} />
}

function History({ profile, onLeave }: { profile: Profile; onLeave: () => void }) {
  const { setProfile } = useProfile()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const switchButton = useRef<HTMLButtonElement>(null)
  const focusOnOpen = useCallback((el: HTMLElement | null) => el?.focus(), [])

  const ratings = profile.films.flatMap((f) => (f.rating == null ? [] : [f.rating]))
  const average = ratings.reduce((a, b) => a + b, 0) / ratings.length

  function switchUser() {
    onLeave()
    setProfile(null)
    navigate('/')
  }

  async function deleteStored() {
    if (!profile.deletionToken) return false
    setBusy(true)
    setNote(null)
    try {
      await api.deleteData(profile.deletionToken)
      setProfile({ ...profile, consentedAt: undefined, deletionToken: undefined })
      setNote('Your stored ratings will be removed the next time the pipeline runs.')
      return true
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'That did not go through. Try again.')
      return false
    } finally {
      setBusy(false)
    }
  }

  return (
    <Shell title="Your history" ads={false}>
      <PageTitle title="Your history">
        {[
          profile.name,
          `${profile.matched.toLocaleString()} films`,
          `${ratings.length.toLocaleString()} rated`,
          ratings.length > 0 && `average ${average.toFixed(1)} of 5`,
          profile.unmatched > 0 && `${profile.unmatched.toLocaleString()} not in the catalog`,
          `imported ${prettyDate(profile.importedAt)}`,
        ]
          .filter(Boolean)
          .join(' · ')}
      </PageTitle>
      {profile.source === 'username' && (
        <p className="m-0 max-w-[62ch] text-sm text-muted">
          Imported from a username, so only your latest entries are included. An export would add
          the rest of your history.
        </p>
      )}

      <TasteProfile profile={profile} />

      <div className="grid grid-cols-1 items-start gap-x-6 lg:grid-cols-2">
        <section aria-labelledby="add-h">
          <h2 id="add-h" className="sec">
            Add more history
          </h2>
          <div className="panel">
            <ImportForm mode="add" />
          </div>
        </section>

        <section id="consent" aria-labelledby="data-h">
          <h2 id="data-h" className="sec">
            Your data
          </h2>
          <div className="panel flex flex-col items-start gap-4">
            <p className="m-0">
              {profile.consentedAt
                ? `PlotPoints keeps my imported ratings to improve the project. I agreed on ${prettyDate(
                    profile.consentedAt,
                  )} and can delete them at any time.`
                : 'This browser has no deletion token, so it does not know of a stored copy of your ratings. The Privacy page says what is sent to the server and what is saved.'}
            </p>
            <div className="flex flex-wrap gap-3">
              {profile.deletionToken && (
                <button type="button" disabled={busy} onClick={deleteStored} className="btn secondary">
                  Delete my data
                </button>
              )}
              <button
                ref={switchButton}
                type="button"
                disabled={busy}
                aria-expanded={profile.deletionToken ? confirming : undefined}
                onClick={() => (profile.deletionToken ? setConfirming(true) : switchUser())}
                className="btn secondary"
              >
                Switch user
              </button>
            </div>
            {confirming && profile.deletionToken && (
              <div
                role="group"
                aria-labelledby="switch-h"
                className="flex min-w-0 flex-col gap-3 rounded-lg border-2 border-line p-4"
              >
                <h3 id="switch-h" ref={focusOnOpen} tabIndex={-1} className="m-0 text-base font-bold">
                  A copy of your ratings is stored
                </h3>
                <p className="m-0">
                  Switching makes this browser forget the token that deletes that copy. Delete the
                  copy now, or save the token to delete it later from the Privacy page.
                </p>
                <code className="select-all break-all rounded-lg bg-bg px-3 py-2">
                  {profile.deletionToken}
                </code>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={busy}
                    className="btn primary lg"
                    onClick={async () => {
                      if (await deleteStored()) switchUser()
                    }}
                  >
                    Delete my copy and switch
                  </button>
                  <button type="button" disabled={busy} className="btn secondary lg" onClick={switchUser}>
                    Keep it and switch
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    className="btn ghost lg"
                    onClick={() => {
                      setConfirming(false)
                      setNote(null)
                      switchButton.current?.focus()
                    }}
                  >
                    Cancel
                  </button>
                </div>
                {note && (
                  <p role="alert" className="m-0">
                    {note}
                  </p>
                )}
              </div>
            )}
            {note && !confirming && (
              <p role="status" className="m-0 text-muted">
                {note}
              </p>
            )}
          </div>
        </section>
      </div>
    </Shell>
  )
}
