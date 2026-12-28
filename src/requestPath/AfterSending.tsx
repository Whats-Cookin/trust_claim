// For the signer. It is saved and signed, and nobody has told the person who asked: sending it on
// comes first. What they add later shows at the same address, so nothing is lost by sending now.
import { useCallback, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import Additions from './Additions'
import Edit from './Edit'
import { Icon } from './icons'
import { keepSent, sentOn } from './keys'
import { PieceView } from './PieceView'
import { CopyButton, hasShareSheet, OwnApps, share } from './sharing'
import type { Piece, View } from './types'

/** The signer's to correct or take down. */
const YourOwn = ({ piece, onEdit, onDelete }: { piece: Piece; onEdit: () => void; onDelete: () => Promise<void> }) => {
  const [sure, setSure] = useState(false)
  const [failed, setFailed] = useState(false)
  if (!sure) {
    return (
      <p className='your-own'>
        <button type='button' className='as-link' onClick={onEdit}>
          Edit
        </button>
        <button type='button' className='as-link' onClick={() => setSure(true)}>
          Delete
        </button>
      </p>
    )
  }
  return (
    <p className='your-own'>
      <span>Gone for you and for {piece.on.name}.</span>
      <button type='button' className='as-link' onClick={() => onDelete().catch(() => setFailed(true))}>
        Yes, delete it
      </button>
      <button type='button' className='as-link' onClick={() => setSure(false)}>
        Keep it
      </button>
      {failed && (
        <span className='problem' role='alert'>
          That didn’t work. Try again.
        </span>
      )}
    </p>
  )
}

interface AfterSendingProps {
  view: View
  piece: Piece
  emailCodes: boolean
  signerKey: string
  onAdded: () => Promise<void>
  onDelete: () => Promise<void>
  children: ReactNode
}

const AfterSending = ({ view, piece, emailCodes, signerKey, onAdded, onDelete, children }: AfterSendingProps) => {
  const [editing, setEditing] = useState(false)
  const [sent, setSent] = useState(() => sentOn(piece.id))
  const pieceBox = useRef<HTMLDivElement>(null)
  const message = `${view.words.tell}\n${piece.address}`

  const onSent = () => {
    keepSent(piece.id)
    setSent(true)
  }
  // What was added shows on the piece, above where it was added.
  const showAdded = useCallback(async () => {
    await onAdded()
    pieceBox.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [onAdded])

  const edit = (open: boolean) => {
    setEditing(open)
    window.scrollTo(0, 0)
  }

  if (editing) {
    return (
      <Edit
        view={view}
        piece={piece}
        signerKey={signerKey}
        onSigned={() => onAdded().then(() => edit(false))}
        onClose={() => edit(false)}
      />
    )
  }
  return (
    <>
      <h1 className='heading'>{sent ? `Thank you, ${piece.name}` : `Signed. Now send it to ${piece.on.name}`}</h1>
      <div className='send-on'>
        {hasShareSheet() ? (
          <button
            type='button'
            className={sent ? 'button wide plain' : 'button wide'}
            onClick={() => share({ text: message }).then(handedOver => handedOver && onSent())}
          >
            <Icon name='send' />
            {sent ? 'Send again' : 'Send'}
          </button>
        ) : (
          <div className='ways'>
            <OwnApps message={message} subject={view.words.tell} onUsed={onSent} />
            {/* Copied is not sent yet, so this visit still says to send it. */}
            <CopyButton text={piece.address} icon='link' onCopied={() => keepSent(piece.id)}>
              Copy link
            </CopyButton>
          </div>
        )}
      </div>
      <div ref={pieceBox} className='signed-piece'>
        <PieceView piece={piece} />
      </div>
      <YourOwn piece={piece} onEdit={() => edit(true)} onDelete={onDelete} />
      <Additions
        piece={piece}
        here={`/${view.route}/${piece.id}`}
        emailCodes={emailCodes}
        signerKey={signerKey}
        onAdded={showAdded}
      />
      {children}
    </>
  )
}

export default AfterSending
