// The letter the person who asks already has: a PDF to sign, or a draft in Word. Nobody has to have one.
import { useRef } from 'react'
import { Problem } from './AnswerBoxes'
import { Icon } from './icons'

const MAX_BYTES = 10 * 1024 * 1024
const KINDS =
  '.pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain'
/** What is wrong with a file before it is sent anywhere. */
export const problemWithFile = (file: File): string | undefined =>
  !/\.(pdf|docx|txt)$/i.test(file.name)
    ? 'Choose a PDF or a Word file (.docx)'
    : file.size > MAX_BYTES
    ? 'That file is too large. It can be up to 10 MB.'
    : undefined
export const isPdfName = (name: string) => /\.pdf$/i.test(name)

interface LetterFileProps {
  /** The name of the file that is there. */
  name?: string
  /** They sign it as it is, or change it first. */
  signedAsIs?: boolean
  /** Whoever adds it writes and signs it too. */
  own?: boolean
  busy?: boolean
  problem?: string
  onChoose: (file: File) => void
  onRemove: () => void
}

const LetterFile = ({ name, signedAsIs, own, busy, problem, onChoose, onRemove }: LetterFileProps) => {
  const input = useRef<HTMLInputElement>(null)
  return (
    <div className='letter-file'>
      <input
        ref={input}
        className='unseen'
        type='file'
        name='document'
        accept={KINDS}
        tabIndex={-1}
        aria-label='The letter, if you have it'
        onChange={event => {
          const file = event.target.files?.[0]
          event.target.value = '' // the same file can be chosen again
          if (file) onChoose(file)
        }}
      />
      {name ? (
        <div className='chosen'>
          <span className='file-name'>
            <Icon name='file' />
            <span>{name}</span>
          </span>
          <button type='button' className='as-link' disabled={busy} onClick={onRemove}>
            Remove
          </button>
          <span className='hint'>
            {own
              ? signedAsIs
                ? 'You sign it as it is.'
                : 'You can change it before you sign.'
              : signedAsIs
              ? 'They sign it as it is.'
              : 'They can change it before they sign.'}
          </span>
        </div>
      ) : (
        <button type='button' className='add-file' disabled={busy} onClick={() => input.current?.click()}>
          <Icon name='file' />
          <span>
            {busy ? 'One moment' : 'Add the letter, if you have it'}
            <span className='hint'>A PDF to sign, or a draft in Word</span>
          </span>
        </button>
      )}
      <Problem>{problem}</Problem>
    </div>
  )
}

export default LetterFile
