// For the person who was asked: words or a video, their name, sign.
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { checkAuth, getIdentityHints } from '../utils/authUtils'
import AnswerBoxes, { missingFrom } from './AnswerBoxes'
import { goToProblem, linkHolder, problemsOf, requestAgain, sendAnswer, without } from './api'
import type { Problems, Said } from './api'
import { Icon } from './icons'
import {
  draftOf,
  dropDraft,
  isAsker,
  keepDraft,
  keepLetterhead,
  keepSigned,
  letterhead,
  makeKey,
  ownPage,
  signedOn,
  signerName
} from './keys'
import { letterStart } from './LetterBoxes'
import { PersonLink } from './PieceView'
import { sessionAccount, SignAs } from './SignIns'
import type { RequestPage } from './types'
import YourVideo from './YourVideo'
import { capital } from './words'

const VideoBox = lazy(() => import('./VideoBox'))

const Write = ({ page }: { page: RequestPage }) => {
  const { view, token } = page
  const [asker, setAsker] = useState({ name: page.name, link: page.link, document: page.document })
  const [again] = useState(() => new URLSearchParams(window.location.search).has('again'))
  // The link opens this page for the person who asked too, to see it or to hand their phone to someone.
  const [theirs] = useState(() => isAsker(token))
  // Someone who already answered comes back to what they sent.
  const [sentBefore] = useState(() => (theirs || again ? undefined : signedOn(token)))
  const [draft] = useState(() => draftOf(token))
  // Made once for this answer, so sending it again after a lost reply never makes a second one.
  const [key] = useState(() => draft.key ?? makeKey())
  const [holder] = useState(() => linkHolder(key, token))
  const [start] = useState<Said>(() => {
    const letter = view.letter ? letterStart(draft, page.document, theirs ? {} : letterhead()) : {}
    const known = theirs ? '' : (checkAuth() && getIdentityHints().name) || (again ? '' : signerName(view))
    // A letter that is up already, waiting for its author: their name is on it, and their signature.
    const waiting = page.unsigned && { name: draft.name ?? page.unsigned.by, signedBefore: draft.signedBefore ?? true }
    return {
      ...draft,
      words: draft.words ?? '',
      ...letter,
      name: draft.name ?? (known || letter.name || ''),
      ...waiting
    }
  })
  const [said, setSaid] = useState(start)
  const [videoUrl, setVideoUrl] = useState(draft.videoUrl)
  const [recording, setRecording] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [sending, setSending] = useState<'no' | 'after-upload' | 'now'>('no')
  const [problems, setProblems] = useState<Problems>({})
  // Shown before they sign. Someone else holding the asker's phone does not sign as the asker.
  const [account, setAccount] = useState(() => (theirs ? null : sessionAccount()))
  const form = useRef<HTMLFormElement>(null)
  const { words, name, stars, ink } = said

  useEffect(() => {
    if (sentBefore) window.location.replace(`/${view.route}/${sentBefore.id}`)
  }, [sentBefore, view.route])
  // In-app browsers get closed mid-sentence.
  useEffect(() => {
    if (said === start && !videoUrl) return
    if (words || stars || name || ink || videoUrl) keepDraft(token, { ...said, videoUrl, key })
    else dropDraft(token)
  }, [token, start, said, videoUrl, key])

  const stopAt = (found: Problems) => {
    setProblems(found)
    setSending('no')
    goToProblem(form.current, found)
  }
  const send = async () => {
    const missing = missingFrom(said, !!videoUrl || uploading, asker.document)
    if (Object.keys(missing).length) return stopAt(missing)
    setProblems({})
    if (uploading) return setSending('after-upload')
    setSending('now')
    try {
      const answer = { ...said, videoUrl, about: asker.link, document: asker.document }
      const id = await sendAnswer(token, key, answer, !!account)
      if (said.letter) keepLetterhead(said)
      keepSigned({ id, token, key, name: name.trim() })
      dropDraft(token)
      window.location.replace(`/${view.route}/${id}#${key}`)
    } catch (err: any) {
      if (err?.response?.data?.changed) await requestAgain(view.route, token).then(setAsker, () => undefined)
      stopAt(problemsOf(err, 'That didn’t go through. Try again.'))
    }
  }
  // They pressed Sign while the video was still going up.
  useEffect(() => {
    if (sending === 'after-upload' && !uploading) send()
  }, [sending, uploading])

  const isPublic = (
    <p className='note'>
      <Icon name='globe' />
      Public, with your name on it
    </p>
  )

  if (sentBefore) return null
  return (
    <main className={view.letter ? 'middle for-letter' : 'middle'}>
      {theirs && (
        <p className='preview-bar'>
          Your link opens this page.{' '}
          <a href={ownPage(view.route, token)}>
            {capital(view.words.many)} for {asker.name}
          </a>
        </p>
      )}
      <h1 className='heading'>{view.words.asked.replace('{name}', () => asker.name)}</h1>
      {/* A letter takes a while to write, so it says this first. */}
      {view.letter && isPublic}
      <form
        ref={form}
        className={view.letter ? 'form' : 'box form'}
        noValidate
        onSubmit={event => {
          event.preventDefault()
          if (sending === 'no') send()
        }}
      >
        <PersonLink href={asker.link} />
        <AnswerBoxes
          view={view}
          said={said}
          problems={problems}
          about={asker.name}
          document={asker.document}
          onChange={part => {
            setSaid(have => ({ ...have, ...part }))
            setProblems(have => Object.keys(part).reduce(without, have))
          }}
        >
          {videoUrl ? (
            <YourVideo src={videoUrl} onRemove={() => setVideoUrl(undefined)} />
          ) : recording ? (
            <Suspense fallback={<div className='pic waiting' />}>
              <VideoBox
                uploadHeaders={holder}
                onUploaded={url => {
                  setVideoUrl(url)
                  setUploading(false)
                  setRecording(false)
                }}
                onUploading={going => {
                  setUploading(going)
                  if (going) setProblems(have => without(have, 'words'))
                }}
                onClose={() => {
                  setUploading(false)
                  setRecording(false)
                }}
              />
            </Suspense>
          ) : (
            <button type='button' className='add-video' onClick={() => setRecording(true)}>
              <Icon name='video' />
              Record a video
            </button>
          )}
        </AnswerBoxes>
        {!view.letter && isPublic}
        <SignAs
          account={account}
          returnTo={window.location.pathname + window.location.search}
          onChange={withAccount => {
            const { name: known } = getIdentityHints()
            setAccount(withAccount ? sessionAccount() : null)
            if (withAccount && known) setSaid(have => (have.name ? have : { ...have, name: known }))
          }}
        />
        <button className='button' disabled={sending !== 'no'}>
          {sending === 'no' ? (
            <>
              <Icon name='sign' />
              Sign
            </>
          ) : sending === 'now' ? (
            'One moment'
          ) : (
            'Waiting for your video'
          )}
        </button>
      </form>
    </main>
  )
}

export default Write
