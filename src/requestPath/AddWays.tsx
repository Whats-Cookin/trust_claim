// After sending: every way the signer can add to it, all in sight, each one tap away and opened in
// place. Nothing here is needed and there is nothing to dismiss. What is already on it is not offered.
import { lazy, Suspense, useCallback, useEffect, useId, useState } from 'react'
import type { ReactNode } from 'react'
import { signedInVia } from '../utils/authUtils'
import { addTo, linkHolder, problemOf } from './api'
import type { Addition } from './api'
import DrawName from './DrawName'
import { EmailCode, OneBox } from './forms'
import { Icon } from './icons'
import type { Piece, View } from './types'

const VideoBox = lazy(() => import('./VideoBox'))
const GoogleButton = lazy(() => import('./GoogleButton'))

const SIGNED_IN = 'signed-in'
const PROVIDER: Record<string, string> = { Google: 'google-oauth', Bluesky: 'bluesky-oauth' }
// Google turns sign-in away inside the browsers of these apps.
const IN_APP_BROWSER = /FBAN|FBAV|Instagram|LinkedInApp|Line\/|; wv\)/

interface AddWaysProps {
  view: View
  piece: Piece
  emailCodes: boolean
  signerKey: string
  onAdded: () => Promise<void>
}

const AddWays = ({ view, piece, emailCodes, signerKey, onAdded }: AddWaysProps) => {
  const [open, setOpen] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const [added, setAdded] = useState(false)
  const [holder] = useState(() => linkHolder(signerKey))
  const panel = useId()
  const here = `/${view.route}/${piece.id}`
  const signedInWith = signedInVia()
  const has = (provider: string) => piece.signIns.some(s => s.with === provider)

  /** Adds it and shows it. The problem, when there is one, for a form to put beside its box. */
  const add = useCallback(
    async (addition: Addition) => {
      setBusy(true)
      setProblem(null)
      setAdded(false)
      try {
        await addTo(piece.id, signerKey, addition)
        await onAdded()
        setOpen(null)
        setAdded(true)
        return null
      } catch (err) {
        const found = problemOf(err, 'That didn’t go through. Try again.')
        if (!found.field) setProblem(found.error)
        return found
      } finally {
        setBusy(false)
      }
    },
    [piece.id, signerKey, onAdded]
  )

  // Back from signing in with Bluesky, which leaves the page.
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has(SIGNED_IN)) return
    window.history.replaceState(null, '', here)
    if (signedInVia() && !has('Bluesky')) add({ signIn: true })
  }, [])

  const ways: { id: string; icon: string; label: string; body: ReactNode }[] = []
  if (!piece.video) {
    ways.push({
      id: 'video',
      icon: 'video',
      label: 'Video',
      body: <VideoBox uploadHeaders={holder} onUploaded={videoUrl => add({ videoUrl })} />
    })
  }
  if (!piece.drawnName) {
    ways.push({
      id: 'draw',
      icon: 'sign',
      label: 'Draw your name',
      body: <DrawName busy={busy} onDone={drawnName => add({ drawnName })} />
    })
  }
  if (!piece.link) {
    ways.push({
      id: 'link',
      icon: 'link',
      label: 'A link to you',
      body: (
        <OneBox
          label='A link to you'
          placeholder='linkedin.com/in/you'
          kind='url'
          button='Add'
          busy={busy}
          onDone={link => add({ link })}
        />
      )
    })
  }
  if (emailCodes && !piece.emails.length) {
    ways.push({
      id: 'email',
      icon: 'email',
      label: 'Work email',
      body: <EmailCode thing={view.words.one} id={piece.id} signerKey={signerKey} busy={busy} add={add} />
    })
  }
  const bluesky = !has('Bluesky')
  const google = !has('Google') && !IN_APP_BROWSER.test(navigator.userAgent)
  // Someone already signed in here adds that with the same one tap.
  const session = (provider: string) => signedInWith === PROVIDER[provider]
  if (bluesky && !session('Bluesky')) {
    ways.push({
      id: 'bluesky',
      icon: 'bluesky',
      label: 'Bluesky',
      body: (
        <OneBox
          label='Your Bluesky name'
          placeholder='you.bsky.social'
          kind='handle'
          button='Sign in'
          busy={busy}
          onDone={async handle => {
            const { goToBluesky } = await import('../utils/signIn')
            return goToBluesky(handle, `${here}?${SIGNED_IN}`).then(
              () => null,
              () => ({ error: 'Bluesky doesn’t know that name' })
            )
          }}
        />
      )
    })
  }
  if (!ways.length && !bluesky && !google) return null
  const opened = ways.find(way => way.id === open)

  return (
    <section className='box more' aria-labelledby={`${panel}-title`}>
      <h2 className='heading small' id={`${panel}-title`}>
        Add to it, if you like
      </h2>
      <div className='choices'>
        {ways.map(({ id, icon, label }) => (
          <button
            key={id}
            type='button'
            className='choice'
            aria-expanded={open === id}
            aria-controls={panel}
            onClick={() => {
              setProblem(null)
              setAdded(false)
              setOpen(now => (now === id ? null : id))
            }}
          >
            <Icon name={icon} />
            {label}
          </button>
        ))}
        {['Bluesky', 'Google'].map(
          provider =>
            session(provider) &&
            !has(provider) && (
              <button
                key={provider}
                type='button'
                className='choice'
                disabled={busy}
                onClick={() => add({ signIn: true })}
              >
                <Icon name={provider.toLowerCase()} />
                {provider}
              </button>
            )
        )}
        {google && !session('Google') && (
          <Suspense fallback={null}>
            <GoogleButton
              onSignedIn={() => add({ signIn: true })}
              onProblem={() => setProblem('Google sign-in didn’t go through. Try again.')}
            />
          </Suspense>
        )}
      </div>
      <div id={panel} className='panel' hidden={!opened}>
        {opened && (
          <Suspense key={opened.id} fallback={<div className='pic waiting' />}>
            {opened.body}
          </Suspense>
        )}
      </div>
      {problem && (
        <p className='problem' role='alert'>
          {problem}
        </p>
      )}
      <p className='added' role='status'>
        {added && (
          <>
            <Icon name='check' />
            Added
          </>
        )}
      </p>
    </section>
  )
}

export default AddWays
