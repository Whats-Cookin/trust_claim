// One box for a link or an email address, and the sign-ins beside it. Whichever is easiest.
import { lazy, Suspense } from 'react'
import { signedInVia } from '../utils/authUtils'
import { Icon } from './icons'
import type { Piece } from './types'

const GoogleButton = lazy(() => import('./GoogleButton'))

const PROVIDER: Record<string, string> = { Google: 'google-oauth', Bluesky: 'bluesky-oauth' }
// Google turns sign-in away inside the browsers of these apps.
const IN_APP_BROWSER = /FBAN|FBAV|Instagram|LinkedInApp|Line\/|; wv\)/

/** What the box is waiting for. */
export type Asking = 'who' | 'code' | 'bluesky'

const canSignIn = (piece: Piece, provider: string) =>
  !piece.signIns.some(s => s.with === provider) &&
  !(provider === 'Google' && signedInVia() !== PROVIDER.Google && IN_APP_BROWSER.test(navigator.userAgent))

export const takesLink = (piece: Piece) => !piece.link
export const takesEmail = (piece: Piece, emailCodes: boolean) => emailCodes && !piece.emails.length
/** Is there anything left to say about who signed? */
export const canSayMore = (piece: Piece, emailCodes: boolean) =>
  takesLink(piece) || takesEmail(piece, emailCodes) || canSignIn(piece, 'Google') || canSignIn(piece, 'Bluesky')

interface WhoYouAreProps {
  piece: Piece
  emailCodes: boolean
  asking: Asking
  setAsking: (asking: Asking) => void
  /** Where the code went. */
  email: string
  value: string
  setValue: (value: string) => void
  problem: string | null
  busy: boolean
  /** A session is there; put it on the piece. */
  onSignedIn: () => void
  onProblem: (problem: string) => void
}

const BOX = {
  className: 'input',
  autoCapitalize: 'none',
  autoCorrect: 'off',
  spellCheck: false,
  enterKeyHint: 'next'
} as const

const WhoYouAre = (props: WhoYouAreProps) => {
  const { piece, emailCodes, asking, setAsking, email, value, setValue, problem, busy, onSignedIn, onProblem } = props
  const link = takesLink(piece)
  const mail = takesEmail(piece, emailCodes)
  const box = {
    ...BOX,
    value,
    onChange: (e: { target: { value: string } }) => setValue(e.target.value),
    'aria-invalid': !!problem,
    'aria-describedby': 'who-problem'
  }
  const wrong = (
    <span id='who-problem' className='problem' role='alert'>
      {problem}
    </span>
  )

  if (asking === 'code') {
    return (
      <label>
        Type the code we sent to {email}
        {/* The code moves from the mail to the box by itself on phones that offer it. */}
        <input key='code' {...box} inputMode='numeric' autoComplete='one-time-code' maxLength={7} autoFocus />
        {wrong}
        <button type='button' className='as-link' onClick={() => setAsking('who')}>
          Use another address or send a new code
        </button>
      </label>
    )
  }
  if (asking === 'bluesky') {
    return (
      <label>
        Your Bluesky name
        <input key='bluesky' {...box} autoComplete='username' placeholder='you.bsky.social' autoFocus />
        {wrong}
      </label>
    )
  }

  const session = (provider: string) => signedInVia() === PROVIDER[provider]
  const wants = [link && 'LinkedIn', link && 'website', mail && 'work email'].filter(Boolean) as string[]
  const last = wants.pop()
  return (
    <>
      <h2 className='heading small' id='who'>
        Say who you are, if you like
      </h2>
      {last && (
        <div>
          <input
            key='who'
            {...box}
            aria-labelledby='who'
            type='text'
            inputMode={mail ? 'email' : 'url'}
            autoComplete={mail ? 'email' : 'url'}
            placeholder={`Your ${wants.length ? `${wants.join(', ')} or ` : ''}${last}`}
          />
          {problem ? wrong : mail && <span className='hint'>For an email, only the part after the @ will show.</span>}
        </div>
      )}
      {!last && problem && wrong}
      <div className='sign-ins'>
        {(['Google', 'Bluesky'] as const).map(provider => {
          if (!canSignIn(piece, provider)) return null
          if (provider === 'Google' && !session('Google')) {
            return (
              <Suspense key={provider} fallback={null}>
                <GoogleButton
                  onSignedIn={onSignedIn}
                  onProblem={() => onProblem('Google sign-in didn’t go through. Try again.')}
                />
              </Suspense>
            )
          }
          return (
            <button
              key={provider}
              type='button'
              className='choice'
              disabled={busy}
              onClick={() => (session(provider) ? onSignedIn() : setAsking('bluesky'))}
            >
              <Icon name={provider.toLowerCase()} />
              {provider}
            </button>
          )
        })}
      </div>
    </>
  )
}

export default WhoYouAre
