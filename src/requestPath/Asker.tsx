// For the person who asked: their link to send, and the answers as they come in.
import { useCallback, useEffect, useRef, useState } from 'react'
import { answersFor, changeAsker, problemOf, putDocument, removeDocument, takeDown } from './api'
import { PutUp } from './AsPer'
import { Icon } from './icons'
import { alsoAsked, JUST_MADE, keepAsker, linkToSend, messageFor, ownPage } from './keys'
import LetterFile, { problemWithFile } from './LetterFile'
import NameAndLink from './NameAndLink'
import { PieceView, short } from './PieceView'
import { CopyButton, hasShareSheet, onPhone, OwnApps, share } from './sharing'
import Tools from './Tools'
import type { Piece, RequestDocument, RequestPage, View } from './types'

const LOOK_AGAIN_MS = 20000

interface SendBoxProps {
  view: View
  token: string
  name: string
  link: string
  /** A letter to sign goes with it. */
  withFile: boolean
  /** How many have answered. */
  answers: number
  /** The link and the ways to send it, without the message. */
  brief: boolean
}

const SendBox = ({ view, token, name, link, withFile, answers, brief }: SendBoxProps) => {
  const [typed, setTyped] = useState(() => messageFor(token, answers))
  const [handedOver, setHandedOver] = useState(false)
  const box = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    if (document.activeElement !== box.current) setTyped(messageFor(token, answers))
  }, [token, answers])
  const message = typed ?? ((withFile && view.words.messageWithFile) || view.words.message)
  const whole = `${message.trim()}\n${link}`.trim()
  const shown = link.replace(/^https?:\/\//, '')
  const subject = view.words.subject.replace('{name}', () => name)
  const words = !brief && (
    <label>
      Your message
      <textarea
        ref={box}
        className='input'
        rows={onPhone() ? 4 : 2}
        value={message}
        onChange={e => {
          setTyped(e.target.value)
          keepAsker(token, { message: { text: e.target.value, answers } })
        }}
      />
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
        <button
          type='button'
          className='button'
          onClick={() => {
            box.current?.blur()
            share({ text: whole }).then(done => done && setHandedOver(true))
          }}
        >
          <Icon name='send' />
          {handedOver ? 'Send again' : 'Send'}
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

/** The way back to this page without this browser. It is not the link to send, so it takes a second tap. */
const ElsewhereToo = ({ address, many }: { address: string; many: string }) => (
  <details className='elsewhere'>
    <summary>Open this page on another device</summary>
    <p>This link opens your own page. Keep it to yourself.</p>
    {hasShareSheet() ? (
      <button type='button' className='button plain' onClick={() => share({ text: `My ${many}: ${address}` })}>
        <Icon name='keep' />
        Send it to myself
      </button>
    ) : (
      <CopyButton text={address} icon='keep'>
        Copy my own page’s link
      </CopyButton>
    )}
  </details>
)

const Asker = ({ page, accessKey }: { page: RequestPage; accessKey: string }) => {
  const { view, token } = page
  const { words } = view
  const link = window.location.origin + linkToSend(view.route, token)
  const [answers, setAnswers] = useState<Piece[] | null>(null)
  const [changing, setChanging] = useState(false)
  const [asker, setAsker] = useState({ name: page.name, link: page.link })
  // They made the link a moment ago; whoever comes back is told whether anyone answered.
  const [justMade, setJustMade] = useState(() => new URLSearchParams(window.location.search).has(JUST_MADE))
  const [others] = useState(() => alsoAsked(view.route, token))
  const { name } = asker
  // A letter to sign, or a draft of it.
  const [file, setFile] = useState({ there: page.document, busy: false, problem: undefined as string | undefined })
  const changeFile = async (work: () => Promise<RequestDocument | null>) => {
    setFile(have => ({ ...have, busy: true, problem: undefined }))
    try {
      setFile({ there: await work(), busy: false, problem: undefined })
    } catch (err) {
      const { error } = problemOf(err, 'That didn’t go through. Try again.')
      setFile(have => ({ ...have, busy: false, problem: error }))
    }
  }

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

  if (!answers) return <main className='middle' aria-busy='true' />
  const mine = `${window.location.origin}${ownPage(view.route, token)}#${accessKey}`
  const count = answers.length
  // Their own link, by the name its box has: the link they send stays the same.
  const change = view.about === 'PERSON' ? 'Change your name or the link to you' : 'Change the name or website'
  if (changing && !count) {
    return (
      <main className='middle'>
        <h1 className='heading'>{change}</h1>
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
  // Up already, and its author has yet to sign it here.
  const waiting = answers.find(piece => piece.unsigned)
  const letterFile = (
    <LetterFile
      name={file.there?.name}
      signedAsIs={file.there?.kind === 'pdf'}
      busy={file.busy}
      problem={file.problem}
      onChoose={chosen => {
        const wrong = problemWithFile(chosen)
        if (wrong) setFile(have => ({ ...have, problem: wrong }))
        else changeFile(() => putDocument(token, accessKey, chosen))
      }}
      onRemove={() => changeFile(() => removeDocument(token, accessKey).then(() => null))}
    />
  )
  const toWhom = words.steps[0].text
  return (
    <main className='middle'>
      <h1 className='heading'>
        {count
          ? `${name}, you have ${count} ${count === 1 ? words.one : words.many}`
          : justMade
          ? toWhom
          : `${name}, no ${words.many} yet`}
      </h1>

      {/* On top every time: a business sends it to every customer. */}
      <div className='send-on'>
        {(count > 0 || !justMade) && (
          <h2 className='heading small'>{waiting ? `Ask ${waiting.name} to sign it` : toWhom}</h2>
        )}
        {view.letter && file.there && !waiting && letterFile}
        {file.there?.kind === 'pdf' && !count && <PutUp view={view} token={token} accessKey={accessKey} />}
        <SendBox
          view={view}
          token={token}
          name={name}
          link={link}
          withFile={file.there?.kind === 'pdf'}
          answers={count}
          // A person asks each one in their own words; a business asks every customer the same way.
          brief={view.about === 'ORGANIZATION' && count > 0}
        />
        <p className='note'>
          <a className='as-link' href={linkToSend(view.route, token)}>
            <Icon name='eye' />
            See what they see
          </a>
        </p>
        {!count && (
          <p className='note'>
            {!file.there && 'The same link works for everyone you ask. '}
            {words.many[0].toUpperCase() + words.many.slice(1)} show up on this page
            {view.letter ? ', and are public.' : '.'}
          </p>
        )}
      </div>

      {answers.map(piece => (
        <section className='answer' key={piece.id}>
          <PieceView piece={piece} />
          <Tools piece={piece} one={words.one} />
          {piece.unsigned && (
            <p className='your-own'>
              <button type='button' className='as-link' onClick={() => takeDown(piece.id, accessKey).then(look)}>
                Remove
              </button>
            </p>
          )}
        </section>
      ))}

      <div className='after quiet'>
        {view.letter && !file.there && letterFile}
        {count ? (
          <a href={`/${view.route}?new`}>
            <Icon name='plus' />
            Make a link under another name
          </a>
        ) : (
          <button type='button' onClick={() => setChanging(true)}>
            <Icon name='user' />
            {change}
          </button>
        )}
        {others.map(other => (
          <a key={other.token} href={ownPage(view.route, other.token)}>
            <Icon name='link' />
            Your page for {other.name}, {short(other.link)}
          </a>
        ))}
        <ElsewhereToo address={mine} many={words.many} />
      </div>
    </main>
  )
}

export default Asker
