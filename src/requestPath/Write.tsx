// For the person who was asked: words or a video, their name, sign.
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { checkAuth, getIdentityHints } from '../utils/authUtils'
import { linkHolder, Problem, problemOf, sendAnswer } from './api'
import { Icon } from './icons'
import { draftOf, dropDraft, keepDraft, keepSigned, makeKey, signedOn } from './keys'
import { PersonLink } from './PieceView'
import type { RequestPage } from './types'

const VideoBox = lazy(() => import('./VideoBox'))

/** For the views that take a rating. */
const Stars = ({ value, onChange }: { value?: number; onChange: (stars?: number) => void }) => (
  <fieldset className='give-stars'>
    <legend className='unseen'>Stars</legend>
    {[1, 2, 3, 4, 5].map(n => (
      <label key={n} className={value && n <= value ? 'on' : ''}>
        <input
          className='unseen'
          type='radio'
          name='stars'
          checked={value === n}
          onChange={() => onChange(n)}
          // The same star again takes them back.
          onClick={() => value === n && onChange(undefined)}
        />
        <span aria-hidden='true'>★</span>
        <span className='unseen'>{n === 1 ? '1 star' : `${n} stars`}</span>
      </label>
    ))}
  </fieldset>
)

/** All of the form as the other person sees it, with nothing in it to press or fill in. */
const LOOK_ONLY = { inert: '' }

const Write = ({ page, preview }: { page: RequestPage; preview: boolean }) => {
  const { view, token, link } = page
  // Someone who already answered comes back to what they sent.
  const [sentBefore] = useState(() =>
    preview || new URLSearchParams(window.location.search).has('again') ? undefined : signedOn(token)
  )
  const [draft] = useState(() => (preview ? {} : draftOf(token)))
  // Made once for this answer, so sending it again after a lost reply never makes a second one.
  const [key] = useState(() => draft.key ?? makeKey())
  const [holder] = useState(() => linkHolder(key, token))
  const [words, setWords] = useState(draft.words ?? '')
  const [name, setName] = useState(draft.name ?? (preview || !checkAuth() ? '' : getIdentityHints().name))
  const [stars, setStars] = useState(draft.stars)
  const [videoUrl, setVideoUrl] = useState(draft.videoUrl)
  const [recording, setRecording] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [sending, setSending] = useState<'no' | 'after-upload' | 'now'>('no')
  const [problem, setProblem] = useState<Problem | null>(null)
  const nameBox = useRef<HTMLInputElement>(null)
  const wordsBox = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (sentBefore) window.location.replace(`/${view.route}/${sentBefore.id}`)
  }, [sentBefore, view.route])
  // In-app browsers get closed mid-sentence.
  useEffect(() => {
    if (preview) return
    if (words || stars || name || videoUrl) keepDraft(token, { words, stars, name, videoUrl, key })
    else dropDraft(token)
  }, [preview, token, words, stars, name, videoUrl, key])

  const send = async () => {
    if (preview) return
    if (!words.trim() && !videoUrl && !uploading) {
      setSending('no')
      wordsBox.current?.focus()
      return setProblem({ field: 'words', error: 'Write a few words or record a video' })
    }
    if (!name.trim()) {
      nameBox.current?.focus()
      return setProblem({ field: 'name', error: 'Write your name' })
    }
    setProblem(null)
    if (uploading) return setSending('after-upload')
    setSending('now')
    try {
      const id = await sendAnswer(token, key, { words, name, videoUrl, stars })
      keepSigned({ id, token, key })
      dropDraft(token)
      window.location.replace(`/${view.route}/${id}#${key}`)
    } catch (err) {
      setProblem(problemOf(err, 'That didn’t go through. Your words are still here, try again.'))
      setSending('no')
    }
  }
  // They pressed Sign while the video was still going up.
  useEffect(() => {
    if (sending === 'after-upload' && !uploading) send()
  }, [sending, uploading])

  if (sentBefore) return null
  return (
    <main className='middle'>
      {preview && (
        <p className='preview-bar'>
          This is what they see. <a href={`/${view.route}/${token}`}>Back to your page</a>
        </p>
      )}
      <h1 className='heading'>{view.words.asked.replace('{name}', () => page.name)}</h1>
      <form
        className='box form'
        noValidate
        {...(preview && LOOK_ONLY)}
        onSubmit={event => {
          event.preventDefault()
          if (sending === 'no') send()
        }}
      >
        <PersonLink href={link} />
        {view.stars && <Stars value={stars} onChange={setStars} />}
        {recording ? (
          <Suspense fallback={<div className='pic waiting' />}>
            <VideoBox
              uploadHeaders={holder}
              onUploaded={setVideoUrl}
              onRemoved={() => setVideoUrl(undefined)}
              onUploading={setUploading}
              onClose={() => {
                setVideoUrl(undefined)
                setUploading(false)
                setRecording(false)
              }}
            />
          </Suspense>
        ) : videoUrl ? (
          <div className='recorder'>
            <div className='pic playing'>
              <video src={videoUrl} controls playsInline aria-label='Your video' />
            </div>
            <button type='button' className='as-link' onClick={() => setVideoUrl(undefined)}>
              Remove the video
            </button>
          </div>
        ) : (
          <button type='button' className='add-video' onClick={() => setRecording(true)}>
            <Icon name='video' />
            Record a video
          </button>
        )}
        <div>
          <textarea
            ref={wordsBox}
            className='input'
            rows={5}
            maxLength={5000}
            placeholder={view.words.write}
            aria-label={view.words.write}
            aria-invalid={problem?.field === 'words'}
            value={words}
            onChange={e => {
              setWords(e.target.value)
              setProblem(null)
            }}
          />
          {problem?.field === 'words' && (
            <span className='problem' role='alert'>
              {problem.error}
            </span>
          )}
        </div>
        <label>
          Your name
          <input
            ref={nameBox}
            className='input'
            name='name'
            autoComplete='name'
            autoCapitalize='words'
            enterKeyHint='go'
            aria-invalid={problem?.field === 'name'}
            value={name}
            onChange={e => {
              setName(e.target.value)
              setProblem(null)
            }}
          />
          {problem?.field === 'name' && (
            <span className='problem' role='alert'>
              {problem.error}
            </span>
          )}
        </label>
        {problem && !problem.field && (
          <p className='problem' role='alert'>
            {problem.error}
          </p>
        )}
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
      <p className='note'>
        <Icon name='globe' />
        Public, with your name on it
      </p>
    </main>
  )
}

export default Write
