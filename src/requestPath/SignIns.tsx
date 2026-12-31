// The accounts a person can sign with. None is needed, none is used without saying so first, and
// every place that offers them offers the same ones.
import { lazy, Suspense, useState } from 'react'
import type { ReactNode } from 'react'
import { checkAuth, getIdentityHints, signedInVia } from '../utils/authUtils'
import { Problem } from './AnswerBoxes'
import { problemOf } from './api'
import { Icon } from './icons'

const GoogleButton = lazy(() => import('./GoogleButton'))

export type Provider = 'Google' | 'Bluesky' | 'Wallet'
const PROVIDER: Record<Provider, string> = {
  Google: 'google-oauth',
  Bluesky: 'bluesky-oauth',
  Wallet: 'ethereum-signature'
}
// Google turns sign-in away inside the browsers of these apps.
const IN_APP_BROWSER = /FBAN|FBAV|Instagram|LinkedInApp|Line\/|; wv\)/
export const hasSession = (provider: Provider) => signedInVia() === PROVIDER[provider]

/** The account this browser is signed in with, in words, or null. */
export const sessionAccount = (): string | null => {
  if (!checkAuth()) return null
  const via = signedInVia()
  const { name } = getIdentityHints()
  if (via === PROVIDER.Wallet) return 'your wallet'
  const of = via === PROVIDER.Google ? 'Google' : via === PROVIDER.Bluesky ? 'Bluesky' : 'LinkedTrust'
  return `your ${of} account${name ? `, ${name}` : ''}`
}

/** Their Bluesky name, and off to Bluesky. Not a form: it stands inside others. */
const BlueskyName = ({ returnTo, onCancel }: { returnTo: string; onCancel: () => void }) => {
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string>()
  const go = async () => {
    if (busy || !typed.trim()) return
    setBusy(true)
    try {
      await (await import('../utils/signIn')).goToBluesky(typed, returnTo)
    } catch (err) {
      setProblem(problemOf(err, 'That didn’t go through. Try again.').error)
      setBusy(false)
    }
  }
  return (
    <div className='form bluesky-name'>
      <label>
        Your Bluesky name
        <input
          className='input'
          autoComplete='username'
          placeholder='you.bsky.social'
          autoCapitalize='none'
          autoCorrect='off'
          spellCheck={false}
          enterKeyHint='go'
          autoFocus
          aria-invalid={!!problem}
          value={typed}
          onChange={e => {
            setTyped(e.target.value)
            setProblem(undefined)
          }}
          onKeyDown={e => {
            if (e.key !== 'Enter') return
            e.preventDefault()
            go()
          }}
        />
        <Problem>{problem}</Problem>
      </label>
      <button type='button' className='button' disabled={busy || !typed.trim()} onClick={go}>
        {busy ? 'One moment' : 'Go to Bluesky'}
      </button>
      <button type='button' className='as-link' onClick={onCancel}>
        Cancel
      </button>
    </div>
  )
}

interface SignInsProps {
  /** Not offered: it is there already. */
  without?: Provider[]
  busy?: boolean
  /** Where Bluesky brings them back to. */
  returnTo: string
  onSignedIn: () => void
  /** More choices, before and after. */
  before?: ReactNode
  after?: ReactNode
}

/** One tap uses the account this browser is signed in with; the others open their own sign-in. */
export const SignIns = ({ without = [], busy, returnTo, onSignedIn, before, after }: SignInsProps) => {
  const [bluesky, setBluesky] = useState(false)
  const [problem, setProblem] = useState<string>()
  if (bluesky) return <BlueskyName returnTo={returnTo} onCancel={() => setBluesky(false)} />
  const offered = (provider: Provider) => !without.includes(provider)
  const wallet = async () => {
    setProblem(undefined)
    try {
      await (await import('../utils/signIn')).signInWithWallet()
      onSignedIn()
    } catch (err: any) {
      setProblem(
        typeof window.ethereum === 'undefined'
          ? 'There is no wallet in this browser.'
          : problemOf(err, 'The wallet didn’t sign. Try again.').error
      )
    }
  }
  return (
    <>
      <div className='choices' aria-busy={busy}>
        {before}
        {offered('Google') &&
          (hasSession('Google') ? (
            <button type='button' className='choice' disabled={busy} onClick={onSignedIn}>
              <Icon name='google' />
              Google
            </button>
          ) : (
            !IN_APP_BROWSER.test(navigator.userAgent) && (
              <Suspense fallback={null}>
                <GoogleButton
                  onSignedIn={onSignedIn}
                  onProblem={() => setProblem('Google sign-in didn’t go through. Try again.')}
                />
              </Suspense>
            )
          ))}
        {offered('Bluesky') && (
          <button
            type='button'
            className='choice'
            disabled={busy}
            onClick={() => (hasSession('Bluesky') ? onSignedIn() : setBluesky(true))}
          >
            <Icon name='bluesky' />
            Bluesky
          </button>
        )}
        {offered('Wallet') && (
          <button
            type='button'
            className='choice'
            disabled={busy}
            onClick={() => (hasSession('Wallet') ? onSignedIn() : wallet())}
          >
            <Icon name='wallet' />
            Wallet
          </button>
        )}
        {after}
      </div>
      <Problem>{problem}</Problem>
    </>
  )
}

/** Before they sign: what goes with their name, and the other ways. */
export const SignAs = ({
  account,
  returnTo,
  onChange
}: {
  /** The account it will be signed with, or null for their name only. */
  account: string | null
  returnTo: string
  onChange: (withAccount: boolean) => void
}) => {
  const [open, setOpen] = useState(false)
  const choose = (withAccount: boolean) => {
    onChange(withAccount)
    setOpen(false)
  }
  return (
    <div className='sign-as'>
      <p className='note'>
        <Icon name='user' />
        {account ? `Signed with ${account}` : 'Signed with your name only'}
        <button type='button' className='as-link' aria-expanded={open} onClick={() => setOpen(is => !is)}>
          {account ? 'Change' : 'Add an account'}
        </button>
      </p>
      {open && (
        <SignIns
          returnTo={returnTo}
          onSignedIn={() => choose(true)}
          after={
            account && (
              <button type='button' className='choice' onClick={() => choose(false)}>
                <Icon name='user' />
                My name only
              </button>
            )
          }
        />
      )}
    </div>
  )
}
