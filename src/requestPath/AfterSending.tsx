// After sending, for the signer: one thing at a time, and one button that always leads on. What
// is there when it is pressed gets added; when nothing is, nothing is. It ends with telling the
// person who asked. Their words are saved before any of this starts.
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { signedInVia } from '../utils/authUtils'
import { addTo, askForCode, linkHolder, problemOf } from './api'
import type { ReactNode } from 'react'
import type { Addition } from './api'
import { Icon } from './icons'
import Pad from './Pad'
import { PieceView } from './PieceView'
import { CopyButton, hasShareSheet, OwnApps, share } from './sharing'
import type { Piece, View } from './types'
import WhoYouAre, { canSayMore } from './WhoYouAre'
import type { Asking } from './WhoYouAre'

const VideoBox = lazy(() => import('./VideoBox'))

const SIGNED_IN = 'signed-in'
type Step = 'hand' | 'who' | 'video'

interface AfterSendingProps {
  view: View
  piece: Piece
  emailCodes: boolean
  signerKey: string
  /** Have they been through this before? */
  been: boolean
  onBeen: () => void
  onAdded: () => Promise<void>
  /** What the page shows once the steps are done. */
  children: ReactNode
}

const AfterSending = ({ view, piece, emailCodes, signerKey, been, onBeen, onAdded, children }: AfterSendingProps) => {
  const missing = (step: Step) =>
    step === 'hand' ? !piece.drawnName : step === 'video' ? !piece.video : canSayMore(piece, emailCodes)
  const [backFromBluesky] = useState(() => new URLSearchParams(window.location.search).has(SIGNED_IN))
  // First time through: the two quick ones. A video was offered beside the words already.
  const [left, setLeft] = useState<Step[]>(() =>
    been ? [] : (backFromBluesky ? (['who'] as Step[]) : (['hand', 'who'] as Step[])).filter(missing)
  )
  const [step] = left
  const [hand, setHand] = useState('')
  const [asking, setAsking] = useState<Asking>('who')
  const [value, setValue] = useState('')
  const [email, setEmail] = useState('')
  const [uploading, setUploading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const [told, setTold] = useState(false)
  const [holder] = useState(() => linkHolder(signerKey))
  const bottom = useRef<HTMLDivElement>(null)
  const here = `/${view.route}/${piece.id}`

  const goOn = useCallback(() => {
    setValue('')
    setAsking('who')
    setProblem(null)
    setLeft(steps => steps.slice(1))
  }, [])
  /** Adds it, then goes on. */
  const add = useCallback(
    async (addition: Addition) => {
      setBusy(true)
      setProblem(null)
      try {
        await addTo(piece.id, signerKey, addition)
        await onAdded()
        goOn()
      } catch (err: any) {
        setProblem(problemOf(err, 'That didn’t go through. Try again.').error)
        if (err?.response?.data?.over) setValue('')
      } finally {
        setBusy(false)
      }
    },
    [piece.id, signerKey, onAdded, goOn]
  )

  useEffect(() => {
    if (!step && !been) onBeen()
  }, [step, been, onBeen])
  // The next thing comes into sight by itself.
  const shown = useRef(step)
  useEffect(() => {
    if (shown.current !== step) bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
    shown.current = step
  }, [step])
  // Back from signing in with Bluesky, which leaves the page.
  useEffect(() => {
    if (!backFromBluesky) return
    window.history.replaceState(null, '', here)
    if (signedInVia() && !piece.signIns.some(s => s.with === 'Bluesky')) add({ signIn: true })
  }, [])

  const next = async () => {
    if (busy || uploading) return
    const typed = value.trim()
    if (step === 'hand' && hand) return add({ drawnName: hand })
    if (step !== 'who' || (!typed && asking === 'who')) return goOn()
    if (asking === 'code') {
      return typed ? add({ email, code: typed }) : setProblem('Type the six numbers from the mail')
    }
    if (asking === 'bluesky') {
      if (!typed) return setAsking('who')
      setBusy(true)
      const { goToBluesky } = await import('../utils/signIn')
      return goToBluesky(typed, `${here}?${SIGNED_IN}`).catch(() => {
        setBusy(false)
        setProblem('Bluesky doesn’t know that name')
      })
    }
    if (!emailCodes || !typed.includes('@')) return add({ link: typed })
    setBusy(true)
    setProblem(null)
    try {
      await askForCode(piece.id, signerKey, typed)
      setEmail(typed)
      setValue('')
      setAsking('code')
    } catch (err) {
      setProblem(problemOf(err, 'That didn’t send. Try again.').error)
    } finally {
      setBusy(false)
    }
  }

  const message = `${view.words.tell}\n${piece.address}`
  return (
    <>
      <h1 className='heading'>{been ? `Thank you, ${piece.name}` : `Sent. Thank you, ${piece.name}`}</h1>
      <PieceView piece={piece} hand={step === 'hand' ? <Pad onChange={setHand} /> : undefined} />

      <div className='lead-on' ref={bottom}>
        {step ? (
          <form
            className={step === 'hand' ? 'form' : 'box form'}
            noValidate
            onSubmit={event => {
              event.preventDefault()
              next()
            }}
          >
            {step === 'who' && (
              <WhoYouAre
                piece={piece}
                emailCodes={emailCodes}
                asking={asking}
                setAsking={now => {
                  setAsking(now)
                  setValue('')
                  setProblem(null)
                }}
                email={email}
                value={value}
                setValue={typed => {
                  setValue(typed)
                  setProblem(null)
                }}
                problem={problem}
                busy={busy}
                onSignedIn={() => add({ signIn: true })}
                onProblem={setProblem}
              />
            )}
            {step === 'video' && (
              <>
                <h2 className='heading small'>Say it on video, if you like</h2>
                <Suspense fallback={<div className='pic waiting' />}>
                  <VideoBox
                    uploadHeaders={holder}
                    onUploading={setUploading}
                    onUploaded={videoUrl => add({ videoUrl })}
                  />
                </Suspense>
              </>
            )}
            {step !== 'who' && problem && (
              <p className='problem' role='alert'>
                {problem}
              </p>
            )}
            <button className='button' disabled={busy || uploading}>
              {busy || uploading ? 'One moment' : 'Next'}
            </button>
          </form>
        ) : (
          <>
            {hasShareSheet() ? (
              <button
                type='button'
                className={told ? 'button wide plain' : 'button wide'}
                onClick={() => share({ text: message }).then(sent => sent && setTold(true))}
              >
                <Icon name={told ? 'check' : 'send'} />
                {told ? `You told ${piece.on.name}` : `Let ${piece.on.name} know`}
              </button>
            ) : (
              <>
                <h2 className='heading small'>Let {piece.on.name} know</h2>
                <div className='ways'>
                  <OwnApps message={message} subject={view.words.tell} />
                  <CopyButton text={piece.address} icon='link'>
                    Copy link
                  </CopyButton>
                </div>
              </>
            )}
          </>
        )}
      </div>

      {!step && (['hand', 'video', 'who'] as Step[]).some(missing) && (
        <div className='after quiet'>
          <button type='button' onClick={() => setLeft((['hand', 'video', 'who'] as Step[]).filter(missing))}>
            <Icon name='sign' />
            Add something to it
          </button>
        </div>
      )}
      {!step && children}
    </>
  )
}

export default AfterSending
