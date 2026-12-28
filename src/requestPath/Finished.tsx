// The finished piece, at its own address. Its signer can add to it here; anyone can take it with them.
import { Fragment, useCallback, useState } from 'react'
import AfterSending from './AfterSending'
import { pieceAgain, takeDown } from './api'
import { Icon } from './icons'
import { askedOn, beenThrough, forgetSigned, keepBeenThrough, signerKey } from './keys'
import { PersonLink, PieceView } from './PieceView'
import Tools from './Tools'
import type { Piece, View } from './types'

const HowSigned = ({ piece, onTakeDown }: { piece: Piece; onTakeDown?: () => Promise<void> }) => {
  const [sure, setSure] = useState(false)
  const [failed, setFailed] = useState(false)
  return (
    <details className='how-signed'>
      <summary>How this was signed</summary>
      <dl>
        <dt>Name</dt>
        <dd>As {piece.name} typed it</dd>
        {piece.link && (
          <>
            <dt>Link</dt>
            <dd>Given by the signer</dd>
          </>
        )}
        <dt>Sign-in</dt>
        <dd>{piece.signIns.map(s => s.with).join(' and ') || 'None'}</dd>
        {piece.emails.map(({ domain, shared, when }) => (
          <Fragment key={domain}>
            <dt>Email</dt>
            <dd>
              A code sent to an address at {domain} came back, {when}.{shared && ' Anyone can have an address there.'}
            </dd>
          </Fragment>
        ))}
        {piece.drawnName && (
          <>
            <dt>Drawn name</dt>
            <dd>Drawn by the signer on this page</dd>
          </>
        )}
        <dt>Signature</dt>
        <dd>LinkedTrust signed the words and the name as they were sent, {piece.when}</dd>
        <dt>Record</dt>
        <dd>
          <a href={piece.record}>{piece.record.replace(/^https?:\/\//, '')}</a>
        </dd>
      </dl>
      {onTakeDown &&
        (sure ? (
          <p className='take-down'>
            Gone for you and for {piece.on.name}.{' '}
            <button type='button' className='as-link' onClick={() => onTakeDown().catch(() => setFailed(true))}>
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
        ) : (
          <button type='button' className='as-link' onClick={() => setSure(true)}>
            Delete it
          </button>
        ))}
    </details>
  )
}

const Finished = ({ view, piece: loaded, emailCodes }: { view: View; piece: Piece; emailCodes: boolean }) => {
  const [piece, setPiece] = useState(loaded)
  const [key] = useState(() => signerKey(loaded.id))
  const [been, setBeen] = useState(() => beenThrough(loaded.id))
  const [asked] = useState(() => askedOn(view.route))
  const [gone, setGone] = useState(false)
  const refresh = useCallback(() => pieceAgain(view.route, loaded.id).then(setPiece), [view.route, loaded.id])
  const theirs = asked?.link === piece.on.link && !key

  if (gone) {
    return (
      <main className='middle'>
        <h1 className='heading'>Deleted</h1>
      </main>
    )
  }
  const more = (
    <>
      <HowSigned
        piece={piece}
        onTakeDown={
          key
            ? async () => {
                await takeDown(piece.id, key)
                forgetSigned(piece.id)
                setGone(true)
              }
            : undefined
        }
      />
      <div className={key ? 'after quiet' : 'after'}>
        <a className={key ? '' : 'button plain'} href={`/${view.route}`}>
          <Icon name='plus' />
          {theirs ? 'Ask one more person' : `${view.words.title} ${view.words.titleWord} yourself`}
        </a>
      </div>
    </>
  )
  if (key) {
    return (
      <main className='middle'>
        <AfterSending
          view={view}
          piece={piece}
          emailCodes={emailCodes}
          signerKey={key}
          been={been}
          onBeen={() => {
            keepBeenThrough(piece.id)
            setBeen(true)
          }}
          onAdded={refresh}
        >
          {more}
        </AfterSending>
      </main>
    )
  }
  return (
    <main className='middle'>
      <h1 className='heading with-link'>{piece.on.name}</h1>
      <PersonLink href={piece.on.link} />
      <div className='finished'>
        <PieceView piece={piece} />
      </div>
      <Tools piece={piece} />
      {more}
    </main>
  )
}

export default Finished
