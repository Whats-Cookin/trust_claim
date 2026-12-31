// Everything a signer can add to what they signed. Each one stands on its own: nothing opens,
// and no camera starts, until its button is pressed, and any of them can be left alone.
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import type { FormEvent, InputHTMLAttributes } from 'react'
import { signedInVia } from '../utils/authUtils'
import { addTo, askForCode, linkHolder, problemOf } from './api'
import type { Addition } from './api'
import { Icon } from './icons'
import Pad from './Pad'
import { SignIns } from './SignIns'
import type { Provider } from './SignIns'
import type { Piece } from './types'
import YourVideo from './YourVideo'

const VideoBox = lazy(() => import('./VideoBox'))

const SIGNED_IN = 'signed-in'

type Way = 'hand' | 'video' | 'link' | 'email' | 'code'
type Field = { label: (email: string) => string; button: string; input: InputHTMLAttributes<HTMLInputElement> }

const FIELDS: Partial<Record<Way, Field>> = {
  link: {
    label: () => 'Your LinkedIn or website',
    button: 'Add',
    input: { type: 'text', inputMode: 'url', autoComplete: 'url' }
  },
  email: {
    label: () => 'Your work email',
    button: 'Get a code',
    input: { type: 'text', inputMode: 'email', autoComplete: 'email' }
  },
  // The code moves from the mail to the box by itself on phones that offer it.
  code: {
    label: email => `Type the code we sent to ${email}`,
    button: 'Add',
    input: { inputMode: 'numeric', autoComplete: 'one-time-code', maxLength: 7 }
  }
}

interface AdditionsProps {
  piece: Piece
  /** What the view calls a piece. */
  one: string
  /** This page's own path, for coming back to it. */
  here: string
  emailCodes: boolean
  signerKey: string
  onAdded: () => Promise<void>
}

const Additions = ({ piece, one, here, emailCodes, signerKey, onAdded }: AdditionsProps) => {
  const [open, setOpen] = useState<Way | null>(null)
  /** What was typed, the drawn path, or where the video is. */
  const [value, setValue] = useState('')
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const [holder] = useState(() => linkHolder(signerKey))
  const box = useRef<HTMLFormElement>(null)

  const show = (way: Way | null) => {
    setOpen(way)
    setValue('')
    setProblem(null)
  }
  /** One call at a time, with what went wrong shown where they are. */
  const attempt = async (work: () => Promise<unknown>, after: () => void) => {
    setBusy(true)
    setProblem(null)
    try {
      await work()
      after()
    } catch (err: any) {
      setProblem(problemOf(err, 'That didn’t go through. Try again.').error)
      if (err?.response?.data?.over) setValue('')
    } finally {
      setBusy(false)
    }
  }
  const add = (addition: Addition) =>
    attempt(
      () => addTo(piece.id, signerKey, addition, piece.signIns.length > 0).then(onAdded),
      () => show(null)
    )

  useEffect(() => {
    if (open) box.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [open])
  // Back from signing in with Bluesky, which leaves the page.
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has(SIGNED_IN)) return
    window.history.replaceState(null, '', here)
    if (signedInVia() && !piece.signIns.some(s => s.with === 'Bluesky')) add({ signIn: true })
  }, [])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const typed = value.trim()
    if (busy || !typed) return
    if (open === 'hand') return add({ drawnName: typed })
    if (open === 'video') return add({ videoUrl: typed })
    if (open === 'link') return add({ link: typed })
    if (open === 'code') return add({ email, code: typed })
    if (open === 'email') {
      return attempt(
        () => askForCode(piece.id, signerKey, typed),
        () => {
          setEmail(typed)
          show('code')
        }
      )
    }
  }

  const wrong = problem && (
    <p className='problem' id='add-problem' role='alert'>
      {problem}
    </p>
  )

  if (open) {
    const field = FIELDS[open]
    return (
      <form ref={box} className='add-box box form' noValidate onSubmit={submit}>
        {open === 'hand' && <Pad onChange={setValue} />}
        {open === 'video' &&
          (value ? (
            <YourVideo src={value} />
          ) : (
            <Suspense fallback={<div className='pic waiting' />}>
              <VideoBox uploadHeaders={holder} onUploaded={setValue} />
            </Suspense>
          ))}
        {field && (
          <label>
            {field.label(email)}
            <input
              key={open}
              className='input'
              autoCapitalize='none'
              autoCorrect='off'
              spellCheck={false}
              enterKeyHint='go'
              autoFocus
              aria-invalid={!!problem}
              aria-describedby='add-problem'
              {...field.input}
              value={value}
              onChange={event => {
                setValue(event.target.value)
                setProblem(null)
              }}
            />
            {open === 'email' && !problem && <span className='hint'>Only the part after the @ will show.</span>}
          </label>
        )}
        {wrong}
        {/* The recorder has its own buttons until there is a video to add. */}
        {(open !== 'video' || value) && (
          <button className='button' disabled={busy || !value.trim()}>
            {busy ? 'One moment' : field?.button ?? (open === 'video' ? 'Add this video' : 'Add')}
          </button>
        )}
        {open === 'code' && (
          <button type='button' className='as-link' onClick={() => show('email')}>
            Use another address or send a new code
          </button>
        )}
        <button type='button' className='as-link' onClick={() => show(null)}>
          Cancel
        </button>
      </form>
    )
  }

  const there = piece.signIns.map(s => s.with as Provider)
  const ways: { way: Way; icon: string; text: string; left: boolean }[] = [
    { way: 'hand', icon: 'sign', text: 'Draw your name', left: !piece.drawnName && !piece.letter },
    { way: 'video', icon: 'video', text: 'Record a video', left: !piece.video },
    { way: 'email', icon: 'email', text: 'Work email', left: emailCodes && !piece.emails.length },
    { way: 'link', icon: 'link', text: 'LinkedIn or website', left: !piece.link }
  ]
  const left = ways.filter(way => way.left)
  return (
    <section className='adds'>
      <h2 className='heading small'>Add credibility to your {one}</h2>
      {wrong}
      <SignIns
        without={there}
        busy={busy}
        returnTo={`${here}?${SIGNED_IN}`}
        onSignedIn={() => add({ signIn: true })}
        before={left.map(({ way, icon, text }) => (
          <button key={way} type='button' className='choice' disabled={busy} onClick={() => show(way)}>
            <Icon name={icon} />
            {text}
          </button>
        ))}
      />
    </section>
  )
}

export default Additions
