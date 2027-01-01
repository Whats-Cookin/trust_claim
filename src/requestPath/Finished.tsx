// The finished piece, at its own address. Its signer can add to it here; anyone can take it with them.
import { Fragment, useCallback, useState } from 'react'
import AfterSending from './AfterSending'
import { pieceAgain, removeDocument, takeDown } from './api'
import { Icon } from './icons'
import { Vouch } from './AsPer'
import AskLink from './AskLink'
import Embed from './Embed'
import { askedFor, authoredKey, forgetSigned, signerKey, tokenOf } from './keys'
import { checkAuth } from '../utils/authUtils'
import { PersonLink, PieceView } from './PieceView'
import Tools from './Tools'
import type { Piece, View } from './types'

const WRITTEN = {
  drawn: 'Drawn by the signer on this page',
  typed: 'Their typed name, in a script',
  before: 'On the PDF when it was added'
}

/** What the signature covers. */
const covered = ({ letter, stars, words }: Piece) => {
  const said = letter ? 'letter, its PDF' : [stars && 'stars', words && 'words'].filter(Boolean).join(', the ')
  return said ? `${said} and the name as they were sent` : 'name as it was sent'
}

const HowSigned = ({ piece }: { piece: Piece }) => (
  <details className='how-signed'>
    <summary>How this was signed</summary>
    <dl>
      <dt>Name</dt>
      <dd>{piece.unsigned ? 'From the letter' : `As ${piece.name} typed it`}</dd>
      {piece.link && (
        <>
          <dt>Link</dt>
          <dd>{piece.linkFrom === 'letter' ? 'Given with the letter' : 'Given by the signer'}</dd>
        </>
      )}
      {!piece.unsigned && (
        <>
          <dt>Sign-in</dt>
          <dd>{piece.signIns.map(s => s.with).join(' and ') || 'None'}</dd>
        </>
      )}
      {piece.emails.map(({ domain, shared, when }) => (
        <Fragment key={domain}>
          <dt>Email</dt>
          <dd>
            A code sent to an address at {domain} came back, {when}.{shared && ' Anyone can have an address there.'}
          </dd>
        </Fragment>
      ))}
      {piece.letter?.sheet?.org && (
        <>
          <dt>Organization</dt>
          <dd>As {piece.name} typed it</dd>
        </>
      )}
      {piece.letter && (
        <>
          <dt>{piece.letter.signature === 'before' ? 'Signature by hand' : 'Written name'}</dt>
          <dd>{WRITTEN[piece.letter.signature]}</dd>
        </>
      )}
      {piece.video && (
        <>
          <dt>Video</dt>
          <dd>Given by the signer, unsigned</dd>
        </>
      )}
      <dt>Signature</dt>
      <dd>
        {piece.unsigned
          ? `LinkedTrust signed the PDF as it was added, ${piece.signed}`
          : `LinkedTrust signed the ${covered(piece)}, ${piece.signed}`}
      </dd>
      <dt>Record</dt>
      <dd>
        <a href={piece.record}>{piece.record.replace(/^https?:\/\//, '')}</a>
      </dd>
    </dl>
  </details>
)

/** The claim itself: who is linked to whom, every field, and the source with its signature. */
const Inside = ({ piece }: { piece: Piece }) => (
  <nav className='inside' aria-label='The record'>
    <a href={`/explore/${piece.id}`}>
      <Icon name='graph' />
      Graph
    </a>
    <a href={piece.record}>
      <Icon name='data' />
      All details
    </a>
    <a href={`/api/claims/${piece.id}`} target='_blank' rel='noopener noreferrer'>
      <Icon name='code' />
      JSON with signature
    </a>
  </nav>
)

const Finished = ({ view, piece: loaded, emailCodes }: { view: View; piece: Piece; emailCodes: boolean }) => {
  const [piece, setPiece] = useState(loaded)
  const [key] = useState(() => signerKey(loaded.id))
  const [theirs] = useState(() => !!askedFor(view.route, loaded.on.link))
  const [taking, setTaking] = useState(theirs)
  const [gone, setGone] = useState(false)
  const refresh = useCallback(() => pieceAgain(view.route, loaded.id).then(setPiece), [view.route, loaded.id])

  if (gone) {
    return (
      <main className='middle'>
        <h1 className='heading'>Deleted</h1>
      </main>
    )
  }
  const more = (
    <>
      <Inside piece={piece} />
      <HowSigned piece={piece} />
      <div className={key ? 'after quiet' : 'after'}>
        <AskLink view={view} className={key ? '' : 'button plain'} />
        {key && checkAuth() && (
          <a href='/mine'>
            <Icon name='user' />
            What you wrote for others
          </a>
        )}
      </div>
    </>
  )
  const wide = piece.letter ? 'middle for-letter' : 'middle'
  if (key) {
    return (
      <main className={wide}>
        <AfterSending
          view={view}
          piece={piece}
          emailCodes={emailCodes}
          signerKey={key}
          onAdded={refresh}
          onDelete={async () => {
            // The PDF they put there themselves goes too; one they were sent stays with whoever sent it.
            const token = tokenOf(piece.id)
            const own = authoredKey(token)
            await takeDown(piece.id, key)
            if (token && own) await removeDocument(token, own)
            forgetSigned(piece.id)
            setGone(true)
          }}
        >
          {more}
        </AfterSending>
      </main>
    )
  }
  return (
    <main className={wide}>
      <h1 className='heading with-link'>{piece.on.name}</h1>
      <PersonLink href={piece.on.link} />
      <div className='finished'>
        <PieceView piece={piece} />
      </div>
      {/* Most who open this only read it. The person it is about finds their name here, on any device. */}
      {taking ? (
        <Tools piece={piece} one={view.words.one} embedShown />
      ) : piece.letter ? (
        <div className='take'>
          <a href={piece.letter.pdf} target='_blank' rel='noopener noreferrer'>
            <Icon name='file' />
            PDF
          </a>
        </div>
      ) : (
        <button type='button' className='button plain wide for-them' onClick={() => setTaking(true)}>
          <Icon name='download' />
          For {piece.on.name}: download or share
        </button>
      )}
      {!piece.letter && <Embed id={piece.id} />}
      {piece.unsigned && <Vouch piece={piece} onChanged={refresh} />}
      {more}
    </main>
  )
}

export default Finished
