// The boxes a signer fills in, the same when they write and when they correct.
import type { ReactNode } from 'react'
import type { Problems, Said } from './api'
import LetterBoxes, { missingFromLetter } from './LetterBoxes'
import type { RequestDocument, View } from './types'

/** For the views that take a rating. */
const Stars = ({ value, onChange }: { value?: number; onChange: (stars?: number) => void }) => (
  <fieldset className='give-stars'>
    <legend>Your rating</legend>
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
    <span className='hint'>{value ? `${value} of 5` : 'Optional'}</span>
  </fieldset>
)

export const Problem = ({ children }: { children?: string }) =>
  children ? (
    <span className='problem' role='alert'>
      {children}
    </span>
  ) : null

/** Everything still missing, all at once. */
export const missingFrom = (said: Said, hasVideo: boolean, document?: RequestDocument | null): Problems => {
  const words = said.letter ? missingFromLetter(said, document) : !said.words.trim() && !hasVideo && WORDS_OR_VIDEO
  return { ...(words && { words }), ...(!said.name.trim() && { name: 'Write your name' }) }
}
const WORDS_OR_VIDEO = 'Write a few words or record a video'

interface AnswerBoxesProps {
  view: View
  said: Said
  problems: Problems
  onChange: (part: Partial<Said>) => void
  /** The video, above the words. */
  children?: ReactNode
  /** Who a letter is for, and the file they put there. */
  about: string
  document?: RequestDocument | null
}

const AnswerBoxes = ({ view, said, problems, onChange, children, about, document }: AnswerBoxesProps) =>
  view.letter ? (
    <LetterBoxes said={said} problems={problems} onChange={onChange} about={about} document={document} />
  ) : (
    <>
      {children}
      <div>
        <textarea
          className='input words'
          name='words'
          rows={5}
          maxLength={5000}
          placeholder={view.words.write}
          aria-label={view.words.write}
          aria-invalid={'words' in problems}
          value={said.words}
          onChange={e => onChange({ words: e.target.value })}
        />
        <Problem>{problems.words}</Problem>
      </div>
      {view.stars && <Stars value={said.stars} onChange={stars => onChange({ stars })} />}
      <label>
        Your name
        <input
          className='input'
          name='name'
          autoComplete='name'
          autoCapitalize='words'
          enterKeyHint='go'
          aria-invalid={'name' in problems}
          value={said.name}
          onChange={e => onChange({ name: e.target.value })}
        />
        <Problem>{problems.name}</Problem>
      </label>
      <Problem>{problems['']}</Problem>
    </>
  )

export default AnswerBoxes
