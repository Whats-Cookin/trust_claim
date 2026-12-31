// What the signer wrote, in the boxes they wrote it in. Signing puts the corrected words at the
// address the first ones had, so nothing has to be sent again.
import { useRef, useState } from 'react'
import AnswerBoxes, { missingFrom } from './AnswerBoxes'
import { correctAnswer, goToProblem, problemsOf, without } from './api'
import type { Problems, Said } from './api'
import { Icon } from './icons'
import { keepName } from './keys'
import { letterStart } from './LetterBoxes'
import { PersonLink } from './PieceView'
import type { Piece, RequestDocument, View } from './types'

interface EditProps {
  view: View
  piece: Piece
  signerKey: string
  /** The PDF they were sent to sign. */
  document: RequestDocument | null
  onSigned: () => Promise<void>
  onClose: () => void
}

/** A letter goes back into its boxes. */
const letterAsSaid = ({ letter }: Piece): Partial<Said> => {
  if (!letter) return {}
  const ink = letter.ink ?? ''
  if (!letter.sheet) return { letter: letterStart({}).letter, ink, signedBefore: letter.signature === 'before' }
  const { heading: _, ...sheet } = letter.sheet
  return { letter: sheet, ink, ownWords: true }
}

const Edit = ({ view, piece, signerKey, document, onSigned, onClose }: EditProps) => {
  const [was] = useState<Said>(() => ({
    words: piece.words,
    name: piece.name,
    stars: piece.stars ?? undefined,
    ...letterAsSaid(piece)
  }))
  const [said, setSaid] = useState(was)
  const [busy, setBusy] = useState(false)
  const [problems, setProblems] = useState<Problems>({})
  const form = useRef<HTMLFormElement>(null)

  const stopAt = (found: Problems) => {
    setProblems(found)
    setBusy(false)
    goToProblem(form.current, found)
  }
  const sign = async () => {
    const missing = missingFrom(said, !!piece.video, document)
    if (Object.keys(missing).length) return stopAt(missing)
    if (JSON.stringify(said) === JSON.stringify(was)) return onClose()
    setBusy(true)
    setProblems({})
    try {
      // The accounts that were on it stay on it, and no other is added.
      await correctAnswer(piece.id, signerKey, said, document, piece.signIns.length > 0)
      keepName(piece.id, said.name.trim())
      await onSigned()
    } catch (err) {
      stopAt(problemsOf(err, 'That didn’t go through. Try again.'))
    }
  }

  return (
    <>
      <h1 className='heading'>{view.words.asked.replace('{name}', () => piece.on.name)}</h1>
      <form
        ref={form}
        className={view.letter ? 'form edit' : 'box form edit'}
        noValidate
        onSubmit={event => {
          event.preventDefault()
          if (!busy) sign()
        }}
      >
        <PersonLink href={piece.on.link} />
        <AnswerBoxes
          view={view}
          said={said}
          problems={problems}
          about={piece.on.name}
          document={document}
          onChange={part => {
            setSaid(have => ({ ...have, ...part }))
            setProblems(have => Object.keys(part).reduce(without, have))
          }}
        />
        <button className='button' disabled={busy}>
          {busy ? (
            'One moment'
          ) : (
            <>
              <Icon name='sign' />
              Sign
            </>
          )}
        </button>
        <button type='button' className='as-link' disabled={busy} onClick={onClose}>
          Cancel
        </button>
      </form>
    </>
  )
}

export default Edit
