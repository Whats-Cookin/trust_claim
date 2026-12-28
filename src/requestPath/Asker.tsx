// For the person who asked: their link to send, and the answers as they come in.
import { useCallback, useEffect, useRef, useState } from 'react'
import { answersFor, changeAsker } from './api'
import { Icon } from './icons'
import { alsoAsked, JUST_MADE, keepAsker } from './keys'
import NameAndLink from './NameAndLink'
import { PieceView, short } from './PieceView'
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
  // The phone's share sheet has every way to send; the page offers that one.
  if (hasShareSheet()) {
    return (
      <div className='box form'>
        {words}
        <div className='copy light'>
          <span>{shown}</span>
          <CopyButton text={link} className='as-link'>
            Copy
          </CopyButton>
        </div>
        <button type='button' className='button' onClick={() => share({ text: whole })}>
          <Icon name='send' />
          Send
        </button>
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
  const { view, token } = page
  const { words } = view
  const link = `${window.location.origin}/${view.route}/${token}`
  const [answers, setAnswers] = useState<Piece[] | null>(null)
  const [asking, setAsking] = useState(false)
  const [changing, setChanging] = useState(false)
  const [asker, setAsker] = useState({ name: page.name, link: page.link })
  // They made the link a moment ago; whoever comes back is told whether anyone answered.
  const [justMade, setJustMade] = useState(() => new URLSearchParams(window.location.search).has(JUST_MADE))
  const [others] = useState(() => alsoAsked(view.route, token))
  const sendBox = useRef<HTMLDivElement>(null)
  const { name } = asker

  const look = useCallback(() => {
    answersFor(token, accessKey)
      .then(setAnswers)
      .catch(() => setAnswers(have => have ?? []))
  }, [token, accessKey])
  useEffect(() => {
    look()
    const lookIfSeen = () => document.visibilityState === 'visible' && look()
    const cameBack = () => {
      lookIfSeen()
      if (document.visibilityState === 'visible') setJustMade(false)
    }
    const timer = window.setInterval(lookIfSeen, LOOK_AGAIN_MS)
    document.addEventListener('visibilitychange', cameBack)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', cameBack)
    }
  }, [look])
  useEffect(() => {
    if (justMade) window.history.replaceState(null, '', window.location.pathname + window.location.hash)
  }, [])
  useEffect(() => {
    if (asking) sendBox.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [asking])

  if (!answers) return <main className='middle' aria-busy='true' />
  const mine = `${link}#${accessKey}`
  const count = answers.length
  if (changing && !count) {
    return (
      <main className='middle'>
        <h1 className='heading'>Change the name or link</h1>
        <NameAndLink
          view={view}
          start={asker}
          button='Save'
          className='box form edit'
          onSend={async (newName, newLink) => {
            const saved = await changeAsker(token, accessKey, newName, newLink)
            keepAsker(token, saved)
            setAsker(saved)
            setChanging(false)
            window.scrollTo(0, 0)
          }}
        >
          <button type='button' className='as-link' onClick={() => setChanging(false)}>
            Cancel
          </button>
        </NameAndLink>
      </main>
    )
  }
  return (
    <main className='middle'>
      <h1 className='heading'>
        {count
          ? `${name}, you have ${count} ${count === 1 ? words.one : words.many}`
          : justMade
          ? `${name}, this is your link`
          : `${name}, no ${words.many} yet`}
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
        {count ? (
          <a href={`/${view.route}?new`}>
            <Icon name='plus' />
            Make another link
          </a>
        ) : (
          <button type='button' onClick={() => setChanging(true)}>
            <Icon name='user' />
            Change the name or link
          </button>
        )}
        {others.map(other => (
          <a key={other.token} href={`/${view.route}/${other.token}`}>
            <Icon name='link' />
            Your page for {other.name}, {short(other.link)}
          </a>
        ))}
      </div>
    </main>
  )
}

export default Asker
