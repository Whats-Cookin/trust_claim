// For the person who asked: their link to send, and the answers as they come in.
import { useCallback, useEffect, useRef, useState } from 'react'
import { answersFor } from './api'
import { Icon } from './icons'
import { alsoAsked } from './keys'
import { PieceView } from './PieceView'
import { CopyButton, hasShareSheet, onPhone, OwnApps, share } from './sharing'
import Tools from './Tools'
import type { Piece, RequestPage, View } from './types'

const LOOK_AGAIN_MS = 20000

const SendBox = ({ view, name, link }: { view: View; name: string; link: string }) => {
  const [message, setMessage] = useState(view.words.message)
  const whole = `${message.trim()}\n${link}`.trim()
  const shown = link.replace(/^https?:\/\//, '')
  const subject = view.words.subject.replace('{name}', () => name)
  const words = (
    <label>
      Your message
      <textarea className='input' rows={onPhone() ? 4 : 2} value={message} onChange={e => setMessage(e.target.value)} />
    </label>
  )
  if (hasShareSheet()) {
    return (
      <div className='box form'>
        {words}
        <p className='link-sent'>{shown}</p>
        <button type='button' className='button' onClick={() => share({ text: whole })}>
          <Icon name='send' />
          Send
        </button>
        <div className='ways'>
          <OwnApps message={whole} subject={subject} />
          <CopyButton text={link} icon='link'>
            Copy link
          </CopyButton>
        </div>
      </div>
    )
  }
  return (
    <div className='box form'>
      <div className='copy'>
        <span>{shown}</span>
        <CopyButton text={link} className='button'>
          Copy
        </CopyButton>
      </div>
      {words}
      <div className='ways'>
        <OwnApps message={whole} subject={subject} />
      </div>
    </div>
  )
}

const Asker = ({ page, accessKey }: { page: RequestPage; accessKey: string }) => {
  const { view, token, name } = page
  const { words } = view
  const link = `${window.location.origin}/${view.route}/${token}`
  const [answers, setAnswers] = useState<Piece[] | null>(null)
  const [asking, setAsking] = useState(false)
  const [others] = useState(() => alsoAsked(view.route, token))
  const sendBox = useRef<HTMLDivElement>(null)

  const look = useCallback(() => {
    answersFor(token, accessKey)
      .then(setAnswers)
      .catch(() => setAnswers(have => have ?? []))
  }, [token, accessKey])
  useEffect(() => {
    look()
    const lookIfSeen = () => document.visibilityState === 'visible' && look()
    const timer = window.setInterval(lookIfSeen, LOOK_AGAIN_MS)
    document.addEventListener('visibilitychange', lookIfSeen)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', lookIfSeen)
    }
  }, [look])
  useEffect(() => {
    if (asking) sendBox.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [asking])

  if (!answers) return <main className='middle' aria-busy='true' />
  const mine = `${link}#${accessKey}`
  const count = answers.length
  return (
    <main className='middle'>
      <h1 className='heading'>
        {count ? `${name}, you have ${count} ${count === 1 ? words.one : words.many}` : `${name}, this is your link`}
      </h1>

      {answers.map(piece => (
        <section className='answer' key={piece.id}>
          <PieceView piece={piece} />
          <Tools piece={piece} />
        </section>
      ))}

      <div ref={sendBox} className='send-again'>
        {count > 0 && !asking ? (
          <button type='button' className='button wide' onClick={() => setAsking(true)}>
            <Icon name='plus' />
            Ask one more person
          </button>
        ) : (
          <>
            {count > 0 && <h2 className='heading small'>Send your link to one more person</h2>}
            <SendBox view={view} name={name} link={link} />
            {!count && <p className='note'>Their {words.one} shows up on this page.</p>}
          </>
        )}
      </div>

      <div className='after quiet'>
        <a href={`/${view.route}/${token}?as-guest`}>
          <Icon name='eye' />
          See what they see
        </a>
        {hasShareSheet() ? (
          <button type='button' onClick={() => share({ text: `My ${words.many}: ${mine}` })}>
            <Icon name='keep' />
            Send this page to myself
          </button>
        ) : (
          <CopyButton text={mine} className='' icon='keep'>
            Copy the private link to this page
          </CopyButton>
        )}
        <a href={`/${view.route}?new`}>
          <Icon name='user' />
          Change the name or link
        </a>
        {others.map(other => (
          <a key={other.token} href={`/${view.route}/${other.token}`}>
            <Icon name='link' />
            Your page for {other.name}, {other.link.replace(/^https?:\/\/(www\.)?/, '')}
          </a>
        ))}
      </div>
    </main>
  )
}

export default Asker
