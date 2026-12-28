import { useCallback, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ImportForm } from '../components/ImportForm'
import { NeedProfile } from '../components/NeedProfile'
import { TasteProfile } from '../components/TasteProfile'
import { Shell } from '../components/Shell'
import { PageTitle } from '../components/States'
import { api } from '../lib/api'
import { prettyDate } from '../lib/format'
import { returnPath } from '../lib/importing'
import { useProfile } from '../lib/profile'

/** `/` : the first visit. No navigation, one job. Returning visitors skip straight to their list. */
export function Landing() {
  const { profile } = useProfile()
  const from = returnPath(useLocation().state)
  // also where a first import lands if the profile re-renders this page before the form navigates
  if (profile) return <Navigate to={from ?? '/for-you'} replace />
  return (
    <Shell nav={false} ads={false}>
      <div className="mx-auto flex max-w-[720px] flex-col gap-7 pb-6 pt-9 lg:gap-9 lg:pb-10 lg:pt-[72px]">
        {from && (
          <p role="status" className="m-0 text-center font-bold">
            That page needs your film history first.
          </p>
        )}
        <div className="flex flex-col gap-2.5 text-center lg:gap-3.5">
          <h1 className="m-0 text-balance text-[2.125rem] font-bold leading-[1.08] tracking-[-0.01em] sm:text-[2.75rem] lg:text-[3.5rem]">
            Bring your Letterboxd history
          </h1>
          <p className="m-0 text-balance text-[1.0625rem] text-muted lg:text-[1.3125rem]">
            PlotPoints compares what you rate highly with over 20,000 films and ranks the ones you
            have not seen.
          </p>
        </div>
        <div className="rounded-2xl bg-surface p-5 sm:p-8 lg:rounded-[14px] lg:p-9">
          <ImportForm />
        </div>
        <p className="m-0 text-center text-[0.9375rem] text-muted lg:text-[1.0625rem]">
          Not sure how to export? In Letterboxd, open Settings, then Import &amp; Export, then Export
          Your Data.
        </p>
      </div>
    </Shell>
  )
}

/** `/import` : the returning visitor's view of what is loaded, with switch-user and deletion. */
export function ImportReturning() {
  const { profile, setProfile } = useProfile()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const switchButton = useRef<HTMLButtonElement>(null)
  const focusOnOpen = useCallback((el: HTMLElement | null) => el?.focus(), [])
  // switching on purpose is not a dead end, so it carries no "needs your film history" state
  if (!profile) return leaving ? <Navigate to="/" replace /> : <NeedProfile />

  const rated = profile.films.filter((f) => f.rating != null).length

  function switchUser() {
    setLeaving(true)
    setProfile(null)
    navigate('/')
  }

  async function deleteStored() {
    if (!profile?.deletionToken) return false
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
    <Shell title="Import" ads={false}>
      <PageTitle title="Your history">
        The more films you rate, the sharper the matches. Add an export any time, or start over as
        someone else.
      </PageTitle>

      <section className="flex flex-wrap items-stretch gap-6 pt-8 lg:gap-7 lg:pt-9">
        <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-5 rounded-[14px] bg-surface p-6 lg:p-10">
          <h2 className="m-0 text-[0.9375rem] font-bold uppercase tracking-[0.08em] text-muted">
            Current profile
          </h2>
          <div className="text-[2.125rem] font-bold leading-[1.05] tracking-[-0.01em] lg:text-5xl">
            {profile.name}
          </div>
          <div className="text-[3.5rem] font-bold leading-none tabular-nums text-accent lg:text-[4.75rem]">
            {profile.matched.toLocaleString()} films
          </div>
          <div className="-mt-2.5 text-[1.0625rem] text-muted lg:text-[1.1875rem]">
            {rated.toLocaleString()} rated
            {profile.unmatched > 0 && ` · ${profile.unmatched.toLocaleString()} not in the catalog`}
            {' · imported '}
            {prettyDate(profile.importedAt)}
          </div>
          {profile.source === 'username' && (
            <p className="m-0 text-base text-muted lg:text-lg">
              Imported from a username, so only your latest entries are included. An export would
              add the rest of your history.
            </p>
          )}
          <div className="mt-auto flex flex-wrap gap-3 pt-2">
            <button
              ref={switchButton}
              type="button"
              disabled={busy}
              aria-expanded={profile.deletionToken ? confirming : undefined}
              onClick={() => (profile.deletionToken ? setConfirming(true) : switchUser())}
              className="press min-h-[52px] cursor-pointer rounded-xl border-0 bg-accent px-7 py-3.5 text-lg font-bold text-on lg:min-h-14 lg:text-[1.1875rem]"
            >
              Switch user
            </button>
            <Link
              to="/for-you"
              className="press inline-flex min-h-[52px] items-center rounded-xl bg-surface2 px-7 text-lg font-bold text-ink no-underline lg:min-h-14 lg:text-[1.1875rem]"
            >
              Back to my list
            </Link>
          </div>
          {confirming && profile.deletionToken && (
            <div
              role="group"
              aria-labelledby="switch-h"
              className="flex flex-col gap-3 rounded-xl border-2 border-line p-4"
            >
              <h3
                id="switch-h"
                ref={focusOnOpen}
                tabIndex={-1}
                className="m-0 text-lg font-bold"
              >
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
        </div>

        <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-5 rounded-[14px] bg-surface p-6 lg:p-10">
          <h2 className="m-0 text-[0.9375rem] font-bold uppercase tracking-[0.08em] text-muted">
            Add more history
          </h2>
          <ImportForm mode="add" />
        </div>
      </section>

      <TasteProfile profile={profile} />

      <section
        id="consent"
        className="mt-7 flex flex-wrap items-center justify-between gap-5 rounded-[14px] bg-surface p-6 lg:px-10 lg:py-8"
      >
        <p className="m-0 min-w-0 flex-[1_1_380px] text-base lg:text-lg">
          {profile.consentedAt
            ? `PlotPoints keeps my imported ratings to improve the project. I agreed on ${prettyDate(
                profile.consentedAt,
              )} and can delete them at any time.`
            : 'This browser has no deletion token, so it does not know of a stored copy of your ratings. The Privacy page says what is sent to the server and what is saved.'}
        </p>
        {profile.deletionToken && (
          <button
            type="button"
            disabled={busy}
            onClick={deleteStored}
            className="press min-h-[52px] cursor-pointer rounded-xl border-2 border-line bg-transparent px-6 py-3 text-lg font-bold text-ink disabled:opacity-60"
          >
            Delete my data
          </button>
        )}
        {note && !confirming && (
          <p role="status" className="m-0 basis-full text-base text-muted">
            {note}
          </p>
        )}
      </section>
    </Shell>
  )
}
