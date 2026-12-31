// For the signer. It is signed and already on the page of the person who asked, and says so. Nobody has
// told them: that comes first. What they add later shows at the same address, so nothing is lost by telling now.
import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import Additions from './Additions'
import Edit from './Edit'
import Embed from './Embed'
import { Icon } from './icons'
import { requestAgain } from './api'
import { isAuthored, keepSent, sentOn, tokenOf } from './keys'
import { PieceView } from './PieceView'
import { CopyButton, hasShareSheet, LinkedIn, OwnApps, share } from './sharing'
import type { Piece, RequestDocument, View } from './types'

/** The signer's to correct or take down. */
const YourOwn = ({ piece, onEdit, onDelete }: { piece: Piece; onEdit?: () => void; onDelete: () => Promise<void> }) => {
  const [sure, setSure] = useState(false)
  const [failed, setFailed] = useState(false)
  if (!sure) {
    return (
      <p className='your-own'>
        {onEdit && (
          <button type='button' className='as-link' onClick={onEdit}>
            Edit
          </button>
        )}
        <button type='button' className='as-link' onClick={() => setSure(true)}>
          Delete
        </button>
        {piece.letter && (
          <a className='as-link' href={piece.letter.pdf} target='_blank' rel='noopener noreferrer'>
            PDF
          </a>
        )}
      </p>
    )
  }
  return (
    <p className='your-own'>
      <span>Delete it for you and {piece.on.name}?</span>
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
  // A PDF is signed again from the file they were sent, which this device can still open.
  const [document, setDocument] = useState<RequestDocument | null>(null)
  const token = tokenOf(piece.id)
  const fromPdf = !!piece.letter && !piece.letter.sheet
  useEffect(() => {
    if (fromPdf && token)
      requestAgain(view.route, token).then(
        page => setDocument(page.document),
        () => undefined
      )
  }, [fromPdf, token, view.route])
  const [sent, setSent] = useState(() => sentOn(piece.id))
  const pieceBox = useRef<HTMLDivElement>(null)
  const message = `${view.words.tell}\n${piece.address}`
  // Whoever started a letter themselves has yet to send it; anyone else answered a person who sees it.
  const [authored] = useState(() => !!token && isAuthored(token))
  const tell = `Send it to ${piece.on.name}`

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
        document={document}
        onSigned={() => onAdded().then(() => edit(false))}
        onClose={() => edit(false)}
      />
    )
  }
  return (
    <>
      <h1 className='heading'>
        {sent ? `Thank you, ${piece.name}` : authored ? 'Signed' : `Signed. ${piece.on.name} can see it.`}
      </h1>
      <div className='send-on'>
        {/* On a phone the one button says who to tell. */}
        {!hasShareSheet() && <h2 className='heading small'>{tell}</h2>}
        {hasShareSheet() ? (
          <button
            type='button'
            // A customer has no need to tell a business; someone who did a favor may want to.
            className={sent || view.about === 'ORGANIZATION' ? 'button wide plain' : 'button wide'}
            onClick={() => share({ text: message }).then(handedOver => handedOver && onSent())}
          >
            <Icon name='send' />
            {tell}
          </button>
        ) : (
          <div className='ways'>
            <OwnApps message={message} subject={view.words.tell} onUsed={onSent} />
            {/* Copied is not sent yet, so this visit still says who to tell. */}
            <CopyButton text={piece.address} icon='link' onCopied={() => keepSent(piece.id)}>
              Copy link
            </CopyButton>
          </div>
        )}
      </div>
      <div ref={pieceBox} className='signed-piece'>
        <PieceView piece={piece} />
      </div>
      <div className='take'>
        <LinkedIn address={piece.address} />
        <a href={piece.picture} download={`${piece.name} on ${piece.on.name}.png`} hidden={!!piece.letter}>
          <Icon name='download' />
          Picture
        </a>
      </div>
      <YourOwn piece={piece} onEdit={fromPdf && !document ? undefined : () => edit(true)} onDelete={onDelete} />
      <Additions
        piece={piece}
        one={view.words.one}
        here={`/${view.route}/${piece.id}`}
        emailCodes={emailCodes}
        signerKey={signerKey}
        onAdded={showAdded}
      />
      {!piece.letter && <Embed id={piece.id} />}
      {children}
    </>
  )
}

export default AfterSending
