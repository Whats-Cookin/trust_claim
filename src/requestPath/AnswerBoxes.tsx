// The boxes a signer fills in, the same when they write and when they correct.
import type { ReactNode } from 'react'
import type { Problems, Said } from './api'
import type { View } from './types'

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

export const Problem = ({ children }: { children?: string }) =>
  children ? (
    <span className='problem' role='alert'>
      {children}
    </span>
  ) : null

/** Everything still missing, all at once. */
export const missingFrom = (said: Said, hasVideo: boolean): Problems => ({
  ...(!said.words.trim() && !hasVideo && { words: 'Write a few words or record a video' }),
  ...(!said.name.trim() && { name: 'Write your name' })
})

interface AnswerBoxesProps {
  view: View
  said: Said
  problems: Problems
  onChange: (part: Partial<Said>) => void
  /** The video, between the stars and the words. */
  children?: ReactNode
}

const AnswerBoxes = ({ view, said, problems, onChange, children }: AnswerBoxesProps) => (
  <>
    {view.stars && <Stars value={said.stars} onChange={stars => onChange({ stars })} />}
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
