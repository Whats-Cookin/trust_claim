import { useEffect, useRef, useState } from 'react'
import { changeAsker, createRequest, putDocument } from './api'
import { Icon } from './icons'
import { askedOn, JUST_MADE, keepAuthored, linkToSend, ownPage } from './keys'
import LetterFile, { isPdfName, problemWithFile } from './LetterFile'
import NameAndLink from './NameAndLink'
import { PieceView } from './PieceView'
import type { Piece, View } from './types'
import { capital } from './words'

const Ask = ({ view, example }: { view: View; example: Piece | null }) => {
  const { words } = view
  // A letter can start with whoever writes it.
  const { author } = words
  const [writing, setWriting] = useState(false)
  const [stars, setStars] = useState(true)
  // Someone who already has a link comes back to it and to their answers.
  const [asked] = useState(() =>
    new URLSearchParams(window.location.search).has('new') ? undefined : askedOn(view.route)
  )

  useEffect(() => {
    if (asked) window.location.replace(ownPage(view.route, asked.token))
  }, [asked, view.route])
  if (asked) return null

  // They asked on a page much like this one: a nonprofit's testimonials are not under a business's.
  const [elsewhere] = useState(() => (view.kin ?? []).flatMap(route => askedOn(route) ?? []))

  // For a letter: the one they already have.
  const [file, setFile] = useState<File>()
  const [fileProblem, setFileProblem] = useState<string>()
  // Made already when only the file was turned away: the next try goes on with it.
  const made = useRef<{ token: string; key: string }>()

  const send = async (name: string, link: string) => {
    if (made.current) await changeAsker(made.current.token, made.current.key, name, link)
    else made.current = await createRequest(view.route, name, link, stars)
    const { token, key } = made.current
    if (file) await putDocument(token, key, file)
    if (writing) {
      keepAuthored(token, key)
      return window.location.replace(linkToSend(view.route, token))
    }
    window.location.replace(`${ownPage(view.route, token)}?${JUST_MADE}#${key}`)
  }

  return (
    <main className={example ? 'start' : 'start alone'}>
      <div className='ask'>
        <h1>
          {words.title} <span className='fade-word'>{words.titleWord}</span>
        </h1>
        <p className='sub'>{words.line}</p>
        {author && (
          <div className='either' role='radiogroup' aria-label={`${words.title} ${words.titleWord}`}>
            {[false, true].map(theirs => (
              <label key={String(theirs)} className={writing === theirs ? 'on' : undefined}>
                <input
                  className='unseen'
                  type='radio'
                  name='who'
                  checked={writing === theirs}
                  onChange={() => setWriting(theirs)}
                />
                {theirs ? author.writing : author.asking}
              </label>
            ))}
          </div>
        )}
        <ol className='steps'>
          {(writing && author ? author.steps : words.steps).map(step => (
            <li key={step.text}>
              <span className='tile'>
                <Icon name={step.icon} />
              </span>
              {step.text}
            </li>
          ))}
        </ol>
        {elsewhere.map(own => (
          <a key={own.token} className='button plain own-page' href={ownPage(own.view, own.token)}>
            <Icon name='user' />
            {capital(words.many)} for {own.name}
          </a>
        ))}
        {writing && (
          <p className='note public'>
            <Icon name='globe' />
            Public, with your name on it
          </p>
        )}
        <NameAndLink
          view={view}
          key={String(writing)}
          about={writing ? author : undefined}
          button={writing && author ? author.button : 'Get my link'}
          onSend={send}
          extra={
            view.withoutStars ? (
              <label className='check'>
                <input type='checkbox' checked={stars} onChange={e => setStars(e.target.checked)} />
                Ask for a star rating
              </label>
            ) : (
              view.letter && (
                <LetterFile
                  name={file?.name}
                  signedAsIs={!!file && isPdfName(file.name)}
                  own={writing}
                  problem={fileProblem}
                  onChoose={chosen => {
                    const wrong = problemWithFile(chosen)
                    setFileProblem(wrong)
                    setFile(wrong ? undefined : chosen)
                  }}
                  onRemove={() => setFile(undefined)}
                />
              )
            )
          }
        />
      </div>
      {example && (
        <div className={example.letter ? 'example desk' : 'example'}>
          <PieceView piece={example} example />
        </div>
      )}
    </main>
  )
}

export default Ask
