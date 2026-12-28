// For the person who was asked: words or a video, their name, sign.
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { checkAuth, getIdentityHints } from '../utils/authUtils'
import AnswerBoxes, { missingFrom } from './AnswerBoxes'
import { goToProblem, linkHolder, problemsOf, requestAgain, sendAnswer, without } from './api'
import type { Problems, Said } from './api'
import { Icon } from './icons'
import { draftOf, dropDraft, keepDraft, keepSigned, makeKey, signedOn, signerName } from './keys'
import { PersonLink } from './PieceView'
import type { RequestPage } from './types'
import YourVideo from './YourVideo'

const VideoBox = lazy(() => import('./VideoBox'))

/** All of the form as the other person sees it, with nothing in it to press or fill in. */
const LOOK_ONLY = { inert: '' }

const Write = ({ page, preview }: { page: RequestPage; preview: boolean }) => {
  const { view, token } = page
  const [asker, setAsker] = useState({ name: page.name, link: page.link })
  const [again] = useState(() => new URLSearchParams(window.location.search).has('again'))
  // Someone who already answered comes back to what they sent.
  const [sentBefore] = useState(() => (preview || again ? undefined : signedOn(token)))
  const [draft] = useState(() => (preview ? {} : draftOf(token)))
  // Made once for this answer, so sending it again after a lost reply never makes a second one.
  const [key] = useState(() => draft.key ?? makeKey())
  const [holder] = useState(() => linkHolder(key, token))
  const [said, setSaid] = useState<Said>(() => ({
    words: draft.words ?? '',
    name: draft.name ?? (preview ? '' : (checkAuth() && getIdentityHints().name) || (again ? '' : signerName())),
    stars: draft.stars
  }))
  const [videoUrl, setVideoUrl] = useState(draft.videoUrl)
  const [recording, setRecording] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [sending, setSending] = useState<'no' | 'after-upload' | 'now'>('no')
  const [problems, setProblems] = useState<Problems>({})
  const form = useRef<HTMLFormElement>(null)
  const { words, name, stars } = said

  useEffect(() => {
    if (sentBefore) window.location.replace(`/${view.route}/${sentBefore.id}`)
  }, [sentBefore, view.route])
  // In-app browsers get closed mid-sentence.
  useEffect(() => {
    if (preview) return
    if (words || stars || name || videoUrl) keepDraft(token, { words, stars, name, videoUrl, key })
    else dropDraft(token)
  }, [preview, token, words, stars, name, videoUrl, key])

  const stopAt = (found: Problems) => {
    setProblems(found)
    setSending('no')
    goToProblem(form.current, found)
  }
  const send = async () => {
    if (preview) return
    const missing = missingFrom(said, !!videoUrl || uploading)
    if (Object.keys(missing).length) return stopAt(missing)
    setProblems({})
    if (uploading) return setSending('after-upload')
    setSending('now')
    try {
      const id = await sendAnswer(token, key, { ...said, videoUrl, about: asker.link })
      keepSigned({ id, token, key, name: name.trim() })
      dropDraft(token)
      window.location.replace(`/${view.route}/${id}#${key}`)
    } catch (err: any) {
      if (err?.response?.data?.changed) await requestAgain(view.route, token).then(setAsker, () => undefined)
      stopAt(problemsOf(err, 'That didn’t go through. Your words are still here, try again.'))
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
      <h1 className='heading'>{view.words.asked.replace('{name}', () => asker.name)}</h1>
      <form
        ref={form}
        className='box form'
        noValidate
        {...(preview && LOOK_ONLY)}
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
