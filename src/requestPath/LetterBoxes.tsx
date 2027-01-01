// The letter while it is written: every line of the sheet is a box. Or the PDF that was put
// there, to read and sign. Only the words and the name have to be filled in.
import { useState } from 'react'
import type { ChangeEvent } from 'react'
import { Problem } from './AnswerBoxes'
import type { Letterhead, Problems, Said } from './api'
import { Icon } from './icons'
import { blankLeft, splitDraft } from './letterDraft'
import { Pages, Script, useBanner } from './LetterView'
import Pad from './Pad'
import type { RequestDocument } from './types'

const PARTS = ['How you know them', 'What you saw them do', 'Your recommendation']

const BLANK = { org: '', place: '', web: '', mail: '', title: '', logo: null }
const USUAL = { greeting: 'To whom it may concern,', closing: 'Sincerely,' }
/** A letter starts from their own letterhead and signature, and from the draft they were sent when there is one. */
export const letterStart = (
  draft: Partial<Said>,
  document?: RequestDocument | null,
  own: Partial<Said> = {}
): Partial<Said> => {
  const usual = { ...BLANK, ...USUAL, ...own.letter }
  const { ink } = own
  if (draft.letter) return { letter: draft.letter, words: draft.words ?? '', parts: draft.parts }
  if (document?.kind !== 'text') return { letter: usual, ink, parts: ['', '', ''] }
  const { words, name, ...boxes } = splitDraft(document.text)
  return { letter: { ...usual, ...boxes }, ink, words, ...(name && { name }) }
}

export const missingFromLetter = (said: Said, document?: RequestDocument | null): string | undefined => {
  if (document?.kind === 'pdf' && !said.ownWords) return undefined
  if (!said.words.trim()) return 'Write the letter'
  const blank = document?.kind === 'text' ? blankLeft(said.words, document.text) : undefined
  return blank && `Fill in ${blank}`
}

const LOGO = { width: 900, height: 360 }
/** The logo as a PNG no larger than a letterhead needs, whatever kind of picture it was. */
const smallPicture = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const picture = new Image()
    picture.onerror = reject
    picture.onload = () => {
      const [w, h] = [picture.naturalWidth || LOGO.width, picture.naturalHeight || LOGO.height]
      const scale = Math.min(1, LOGO.width / w, LOGO.height / h)
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(w * scale))
      canvas.height = Math.max(1, Math.round(h * scale))
      canvas.getContext('2d')?.drawImage(picture, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL('image/png'))
    }
    picture.src = url
  })

interface BoxesProps {
  said: Said
  problems: Problems
  onChange: (part: Partial<Said>) => void
}

/** Their typed name as a signature. Drawing it takes its place. */
const Signature = ({ said, onChange }: Pick<BoxesProps, 'said' | 'onChange'>) => {
  const [drawing, setDrawing] = useState(false)
  const [draw] = useState(() => (ink: string) => onChange({ ink }))
  const { ink, name } = said
  if (drawing) {
    return (
      <div className='signature'>
        <Pad onChange={draw} />
        <button
          type='button'
          className='as-link'
          onClick={() => {
            setDrawing(false)
            onChange({ ink: '' })
          }}
        >
          Use my typed name
        </button>
      </div>
    )
  }
  return (
    <div className='signature'>
      <div className='line-to-sign'>
        {ink?.startsWith('M') ? (
          <svg viewBox='0 0 600 200' role='img' aria-label='Your drawn name'>
            <path d={ink} />
          </svg>
        ) : ink ? (
          <img className='drawn' src={ink} alt='Your drawn name' />
        ) : (
          <Script name={name} />
        )}
      </div>
      <button type='button' className='as-link' onClick={() => setDrawing(true)}>
        {ink ? 'Draw it again' : 'Draw it'}
      </button>
    </div>
  )
}

const NameBox = ({ said, problems, onChange }: BoxesProps) => (
  <label>
    Your name
    <input
      className='input'
      name='name'
      autoComplete='name'
      autoCapitalize='words'
      enterKeyHint='done'
      aria-invalid={'name' in problems}
      value={said.name}
      onChange={e => onChange({ name: e.target.value })}
    />
    <Problem>{problems.name}</Problem>
  </label>
)

/** A PDF: read it, sign it. */
const PdfToSign = (props: BoxesProps & { document: RequestDocument & { kind: 'pdf' } }) => {
  const { said, onChange, document } = props
  return (
    <>
      <Pages pages={document.pages} href={document.src} />
      <div className='box form'>
        <NameBox {...props} />
        {!document.signedInside && (
          <>
            {!said.signedBefore && <Signature said={said} onChange={onChange} />}
            <label className='check'>
              <input
                type='checkbox'
                checked={!!said.signedBefore}
                onChange={e => onChange({ signedBefore: e.target.checked })}
              />
              My signature is already on it
            </label>
          </>
        )}
      </div>
    </>
  )
}

const SheetToWrite = ({ said, problems, onChange, heading, when }: BoxesProps & { heading: string; when: string }) => {
  const letter = said.letter as Letterhead
  const [badLogo, setBadLogo] = useState(false)
  const banner = useBanner(letter.logo)
  const set = (part: Partial<Letterhead>) => onChange({ letter: { ...letter, ...part } })
  const line = (key: Exclude<keyof Letterhead, 'logo'>, label: string, extra: object = {}) => (
    <input
      className='line'
      placeholder={label}
      aria-label={label}
      value={letter[key]}
      onChange={e => set({ [key]: e.target.value })}
      {...extra}
    />
  )
  const chooseLogo = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    smallPicture(file).then(
      logo => {
        setBadLogo(false)
        set({ logo })
      },
      () => setBadLogo(true)
    )
  }
  const { parts } = said
  return (
    <div className='letter writing'>
      <div className='sheet'>
        <p className='optional'>Letterhead (optional)</p>
        <div className={banner ? 'head under-banner' : 'head'}>
          <div className='org'>
            <label className={banner ? 'logo wide' : 'logo'}>
              {letter.logo ? (
                <img src={letter.logo} alt='Your logo or letterhead' />
              ) : (
                <span>
                  <Icon name='image' />
                  Logo or letterhead
                </span>
              )}
              <input
                className='unseen'
                type='file'
                accept='image/*'
                aria-label='Logo or letterhead'
                onChange={chooseLogo}
              />
            </label>
            <textarea
              className='line'
              rows={1}
              placeholder='Organization'
              aria-label='Organization'
              autoComplete='organization'
              value={letter.org}
              onChange={e => set({ org: e.target.value.replace(/\n/g, ' ') })}
            />
          </div>
          <div className='contact'>
            {line('place', 'City', { autoComplete: 'address-level2' })}
            {line('web', 'Website', { inputMode: 'url', autoCapitalize: 'none' })}
            {line('mail', 'Email', { inputMode: 'email', autoCapitalize: 'none', autoComplete: 'email' })}
          </div>
        </div>
        {badLogo && <Problem>That picture can’t be opened. Choose a PNG or a JPEG.</Problem>}
        <div className='body'>
          <p>{when}</p>
          <p>
            <b dir='auto'>{heading}</b>
          </p>
          {line('greeting', 'Greeting', { dir: 'auto' })}
          {(parts ?? [said.words]).map((text, i) => (
            <textarea
              key={i}
              className='line words'
              name='words'
              dir='auto'
              rows={parts ? 3 : 12}
              placeholder={parts ? PARTS[i] : 'The letter'}
              aria-label={parts ? PARTS[i] : 'The letter'}
              aria-invalid={'words' in problems}
              value={text}
              onChange={e => {
                const all = (parts ?? [said.words]).map((was, n) => (n === i ? e.target.value : was))
                onChange({
                  words: all
                    .map(t => t.trim())
                    .filter(Boolean)
                    .join('\n\n'),
                  ...(parts && { parts: all })
                })
              }}
            />
          ))}
          <Problem>{problems.words}</Problem>
          {line('closing', 'Closing', { dir: 'auto' })}
          <Signature said={said} onChange={onChange} />
          <input
            className='line'
            name='name'
            placeholder='Your name'
            aria-label='Your name'
            autoComplete='name'
            autoCapitalize='words'
            aria-invalid={'name' in problems}
            value={said.name}
            onChange={e => onChange({ name: e.target.value })}
          />
          <Problem>{problems.name}</Problem>
          {line('title', 'Title (optional)', { autoComplete: 'organization-title' })}
        </div>
      </div>
    </div>
  )
}

const LetterBoxes = (props: BoxesProps & { document?: RequestDocument | null; about: string }) => {
  const { said, problems, onChange, document, about } = props
  const pdf = document?.kind === 'pdf' ? document : null
  const day = new Date().toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC'
  })
  return (
    <>
      {pdf && !said.ownWords ? (
        <PdfToSign {...props} document={pdf} />
      ) : (
        <SheetToWrite said={said} problems={problems} onChange={onChange} heading={`Re: ${about}`} when={day} />
      )}
      {pdf && (
        <button type='button' className='as-link' onClick={() => onChange({ ownWords: !said.ownWords })}>
          {said.ownWords ? 'Back to the letter they sent' : 'Write my own'}
        </button>
      )}
      <Problem>{problems['']}</Problem>
    </>
  )
}

export default LetterBoxes
