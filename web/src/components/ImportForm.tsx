import { useRef, useState, type DragEvent, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { combineExport, readExportFiles } from '../lib/export'
import {
  fromFeed,
  fromMatch,
  mergeMissing,
  replaceStoredCopy,
  returnPath,
  type ImportOutcome,
} from '../lib/importing'
import { useProfile, type Profile } from '../lib/profile'
import type { Film } from '../lib/types'

/**
 * Import a Letterboxd history, by export (whole history) or by username (latest ~50 entries).
 *
 * `mode="replace"` is the first visit and "switch user": it makes a new profile.
 * `mode="add"` merges into the current profile, a newer rating winning over an older one.
 */
export function ImportForm({ mode = 'replace' }: { mode?: 'replace' | 'add' }) {
  const { profile, setProfile } = useProfile()
  const navigate = useNavigate()
  const { state } = useLocation()
  const fileInput = useRef<HTMLInputElement>(null)
  const [files, setFiles] = useState<File[]>([])
  const [username, setUsername] = useState('')
  // Opt-in: a pre-ticked box is not consent. What is kept is anonymous (see the consent call below).
  const [keep, setKeep] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const adding = mode === 'add'
  // the example history is never merged into or carried over
  const own = profile?.example ? null : profile

  const chooseFiles = (list: FileList | null) => {
    if (list?.length) {
      setFiles(Array.from(list))
      setError(null)
    }
  }
  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    chooseFiles(e.dataTransfer.files)
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    const name = username.trim()
    if (!files.length && !name) {
      setError('Choose your Letterboxd export, or type your username.')
      return
    }
    setBusy(true)
    try {
      let outcome: ImportOutcome
      let source: Profile['source']
      if (files.length) {
        outcome = fromMatch(await api.match(combineExport(await readExportFiles(files))))
        source = 'export'
      } else {
        outcome = fromFeed((await api.importLetterboxd(name)).films)
        source = 'username'
      }
      const films: Film[] = outcome.films
      if (!films.length && !outcome.missing.length)
        throw new Error('No films found in that import.')

      let merged = films
      if (adding && own) {
        const byId = new Map(own.films.map((f) => [f.tmdb_id, f]))
        for (const f of films) byId.set(f.tmdb_id, f)
        merged = [...byId.values()]
      }
      const missing =
        adding && own ? mergeMissing(own.missing ?? [], outcome.missing) : outcome.missing
      const notYet = new Set(missing.filter((m) => m.tmdb_id != null).map((m) => m.tmdb_id))

      // carried over even when nothing new is stored: the token is the only way to delete a copy
      let consentedAt = own?.consentedAt
      let deletionToken = own?.deletionToken
      if (keep) {
        deletionToken = await replaceStoredCopy(deletionToken, api.deleteData, () =>
          api.consent({
            source: source === 'export' ? 'letterboxd-export' : 'letterboxd-username',
            // never the Letterboxd username: ratings are kept anonymously
            films: merged,
          }),
        )
        consentedAt = new Date().toISOString()
      }

      setProfile({
        name: (adding && own?.name) || name || 'You',
        films: merged,
        source: adding && own ? own.source : source,
        username: source === 'username' ? name : own?.username,
        importedAt: new Date().toISOString(),
        matched: merged.filter((f) => !notYet.has(f.tmdb_id)).length,
        unmatched: missing.length,
        consentedAt,
        deletionToken,
        notForMe: adding && own ? own.notForMe : [],
        missing,
      })
      navigate(returnPath(state) ?? '/for-you')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That import failed. Try again.')
    } finally {
      setBusy(false)
    }
  }

  // one submit button, kept next to whatever was filled in last: the username or the file
  const action = (
    <>
      {error && (
        <div id="lb-error" role="alert" className="rounded-lg border border-field px-4 py-3">
          {error}
        </div>
      )}
      <button type="submit" disabled={busy} className="btn primary lg justify-center">
        {busy ? 'Reading your history…' : adding ? 'Add to my list' : 'Find my recommendations'}
      </button>
    </>
  )

  return (
    <form onSubmit={submit} className="flex flex-col gap-6" noValidate>
      <div className="flex flex-col gap-2">
        <label htmlFor="lb-user" className="font-bold">
          {adding ? 'Latest entries for a username' : 'Your Letterboxd username'}
        </label>
        <input
          id="lb-user"
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="for example VetOW"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-describedby={error ? 'lb-hint lb-error' : 'lb-hint'}
          aria-invalid={error ? true : undefined}
          className="min-h-12 w-full min-w-0 rounded-lg border-[1.5px] border-field bg-surface px-4 text-base text-ink"
        />
        {!files.length && action}
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`flex flex-col gap-2 rounded-lg border border-dashed p-4 ${
          dragging ? 'border-accent' : 'border-field'
        }`}
      >
        <div className="font-bold">Or use your full export</div>
        <div className="text-sm text-muted">
          ratings.csv, diary.csv or the whole .zip
          <span className="hidden pointer-fine:inline">. You can also drop it here.</span>
        </div>
        <input
          ref={fileInput}
          type="file"
          accept=".zip,.csv"
          multiple
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => chooseFiles(e.target.files)}
        />
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          className="btn secondary self-start"
        >
          Choose a file
        </button>
        {files.length > 0 && (
          <>
            <div className="break-all font-bold">{files.map((f) => f.name).join(', ')}</div>
            {action}
          </>
        )}
      </div>

      <div className="flex items-start gap-3">
        <input
          id="lb-keep"
          type="checkbox"
          checked={keep}
          onChange={(e) => setKeep(e.target.checked)}
          className="mt-0.5 size-6 flex-none accent-[var(--accent)]"
        />
        <label htmlFor="lb-keep" className="text-sm">
          Keep a copy of my ratings, anonymously, to help improve PlotPoints. You can delete it any
          time from the Privacy page.
        </label>
      </div>

      <div id="lb-hint" className="text-sm text-muted">
        A username only returns your latest 50 or so entries. An export brings your whole history.
      </div>
    </form>
  )
}
