// For the signer. It is saved and signed, and nobody has told the person who asked: sending it on
// comes first. What they add later shows at the same address, so nothing is lost by sending now.
import { useCallback, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import Additions from './Additions'
import { Icon } from './icons'
import { keepSent, sentOn } from './keys'
import { PieceView } from './PieceView'
import { CopyButton, hasShareSheet, OwnApps, share } from './sharing'
import type { Piece, View } from './types'

interface AfterSendingProps {
  view: View
  piece: Piece
  emailCodes: boolean
  signerKey: string
  onAdded: () => Promise<void>
  children: ReactNode
}

const AfterSending = ({ view, piece, emailCodes, signerKey, onAdded, children }: AfterSendingProps) => {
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
