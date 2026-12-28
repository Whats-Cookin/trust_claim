// What the signer wrote, in the boxes they wrote it in. Signing puts the corrected words at the
// address the first ones had, so nothing has to be sent again.
import { useRef, useState } from 'react'
import AnswerBoxes, { missingFrom } from './AnswerBoxes'
import { correctAnswer, goToProblem, problemsOf, without } from './api'
import type { Problems, Said } from './api'
import { Icon } from './icons'
import { keepName } from './keys'
import { PersonLink } from './PieceView'
import type { Piece, View } from './types'

interface EditProps {
  view: View
  piece: Piece
  signerKey: string
  onSigned: () => Promise<void>
  onClose: () => void
}

const Edit = ({ view, piece, signerKey, onSigned, onClose }: EditProps) => {
  const was: Said = { words: piece.words, name: piece.name, stars: piece.stars ?? undefined }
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
    const missing = missingFrom(said, !!piece.video)
    if (Object.keys(missing).length) return stopAt(missing)
    if (said.words === was.words && said.name === was.name && said.stars === was.stars) return onClose()
    setBusy(true)
    setProblems({})
    try {
      await correctAnswer(piece.id, signerKey, said)
      keepName(piece.id, said.name.trim())
      await onSigned()
    } catch (err) {
      stopAt(problemsOf(err, 'That didn’t go through. Your words are still here, try again.'))
    }
  }

  return (
    <>
      <h1 className='heading'>{view.words.asked.replace('{name}', () => piece.on.name)}</h1>
      <form
        ref={form}
        className='box form edit'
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
