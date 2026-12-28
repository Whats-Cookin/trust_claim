// After sending: what the signer can add, one at a time, each skippable. Nothing here is needed.
import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { checkAuth } from '../utils/authUtils'
import { addTo, problemOf } from './api'
import { Icon } from './icons'
import type { Piece, View } from './types'

const VideoBox = lazy(() => import('./VideoBox'))
const SignIn = lazy(() => import('./SignIn'))

const SIGNED_IN = 'signed-in'

interface AddMoreProps {
  view: View
  piece: Piece
  signerKey: string
  onAdded: () => Promise<void>
}

const AddMore = ({ view, piece, signerKey, onAdded }: AddMoreProps) => {
  const steps = [!piece.video && 'video', !piece.link && 'link', !piece.signIn && 'sign-in'].filter(Boolean) as string[]
  const [skipped, setSkipped] = useState<string[]>([])
  const [recording, setRecording] = useState(false)
  const [link, setLink] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const step = steps.find(s => !skipped.includes(s))
  const here = `/${view.route}/${piece.id}`

  const add = useCallback(
    async (addition: Parameters<typeof addTo>[2]) => {
      setBusy(true)
      setProblem(null)
      try {
        await addTo(piece.id, signerKey, addition)
        await onAdded()
        setRecording(false)
      } catch (err) {
        setProblem(problemOf(err, 'That didn’t go through. Try again.').error)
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
    if (checkAuth() && !piece.signIn) add({ signIn: true })
  }, [])

  if (!step) return null
  const card = (title: string, body: ReactNode) => (
    <section className='box form more' aria-label='Optional'>
      <h2 className='heading small'>{title}</h2>
      {body}
      {problem && (
        <p className='problem' role='alert'>
          {problem}
        </p>
      )}
      <button
        type='button'
        className='as-link'
        onClick={() => {
          setProblem(null)
          setRecording(false)
          setSkipped(all => [...all, step])
        }}
      >
        Not now
      </button>
    </section>
  )

  if (step === 'video') {
    return card(
      'Add a video, if you like',
      recording ? (
        <Suspense fallback={<div className='pic waiting' />}>
          <VideoBox onUploaded={videoUrl => add({ videoUrl })} />
        </Suspense>
      ) : (
        <button type='button' className='add-video' onClick={() => setRecording(true)}>
          <Icon name='video' />
          Record a video
        </button>
      )
    )
  }
  if (step === 'link') {
    return card(
      'Add a link to you, if you like',
      <form
        className='one-line'
        noValidate
        onSubmit={event => {
          event.preventDefault()
          if (!busy) add({ link })
        }}
      >
        <input
          className='input'
          aria-label='A link to you'
          autoComplete='url'
          inputMode='url'
          autoCapitalize='none'
          autoCorrect='off'
          spellCheck={false}
          enterKeyHint='done'
          placeholder='linkedin.com/in/you'
          value={link}
          onChange={e => {
            setLink(e.target.value)
            setProblem(null)
          }}
        />
        <button className='button' disabled={busy || !link.trim()}>
          Add
        </button>
      </form>
    )
  }
  return card(
    'Sign in, if you like',
    <>
      <p>Your name then has “Signed in with Google” or “Signed in with Bluesky” under it.</p>
      {checkAuth() ? (
        <button type='button' className='button plain' disabled={busy} onClick={() => add({ signIn: true })}>
          You are signed in. Add it
        </button>
      ) : (
        <Suspense fallback={null}>
          <SignIn returnTo={`${here}?${SIGNED_IN}`} onSignedIn={() => add({ signIn: true })} />
        </Suspense>
      )}
    </>
  )
}

export default AddMore
