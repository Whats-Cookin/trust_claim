import { Fragment, useState } from 'react'
import type { CSSProperties } from 'react'
import LetterView from './LetterView'
import type { Piece } from './types'

export const short = (uri: string) => {
  let text = uri
  try {
    text = decodeURI(uri)
  } catch {
    /* shown as it is */
  }
  return text.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')
}
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

export const PersonLink = ({ href }: { href: string }) => (
  <a className='their-link' href={href} target='_blank' rel='noopener noreferrer nofollow'>
    {short(href)}
  </a>
)

/** The video with its still, or the photo. */
export const Picture = ({ piece }: { piece: Piece }) => {
  const { video, photo, name } = piece
  const [playing, setPlaying] = useState(false)
  const [ratio, setRatio] = useState(video?.ratio ?? null)
  if (!video)
    return photo ? (
      <div className='pic'>
        <img src={photo} alt='' />
      </div>
    ) : null

  const crop = playing ? undefined : video.crop
  const look: CSSProperties | undefined = crop && {
    objectPosition: `${crop.x}% ${crop.y}%`,
    transform: `scale(${crop.zoom})`,
    transformOrigin: `${crop.originX}% ${crop.originY}%`
  }
  const start = (el: HTMLElement) => {
    setPlaying(true)
    el.closest('.pic')?.querySelector('video')?.play()
  }
  return (
    // A phone's upright video keeps more of its height.
    <div
      className={`pic${playing ? ' playing' : ''}`}
      style={ratio ? { aspectRatio: String(Math.min(16 / 9, Math.max(4 / 5, ratio))) } : undefined}
    >
      <video
        src={video.url}
        poster={video.still}
        preload='none'
        playsInline
        controls={playing}
        style={look}
        aria-label={`Video by ${name}`}
        onClick={e => !playing && start(e.currentTarget)}
        onLoadedMetadata={e =>
          e.currentTarget.videoWidth && setRatio(e.currentTarget.videoWidth / e.currentTarget.videoHeight)
        }
      />
      {!playing && (
        <button type='button' className='play' onClick={e => start(e.currentTarget)}>
          <svg viewBox='0 0 48 48' aria-hidden='true'>
            <circle cx='24' cy='24' r='23' fill='none' stroke='#fff' strokeWidth='2.4' />
            <path d='M19 14v20l16-10z' fill='#fff' />
          </svg>
          <span>Video{video.seconds ? ` ${clock(video.seconds)}` : ''}</span>
        </button>
      )}
    </div>
  )
}

/** What the signer added about who they are. */
export const SignerFacts = ({ piece }: { piece: Piece }) => (
  <>
    {piece.link && (
      <span>
        <a href={piece.link} target='_blank' rel='noopener noreferrer nofollow'>
          {short(piece.link)}
        </a>
      </span>
    )}
    {piece.signIns.length > 0 && (
      <span>
        Signed in with{' '}
        {piece.signIns.map(({ with: provider, link }, i) => (
          <Fragment key={provider}>
            {i > 0 && ' and '}
            {link ? (
              <a href={link} target='_blank' rel='noopener noreferrer nofollow'>
                {provider}
              </a>
            ) : (
              provider
            )}
          </Fragment>
        ))}
      </span>
    )}
    {piece.emails.map(({ domain, shared }) => (
      <span key={domain}>{shared ? `${domain} email` : `Email at ${domain}`}</span>
    ))}
  </>
)

/** A finished piece: the video or photo, and over it the words, who, when and the QR code. */
export const PieceView = ({ piece, example = false }: { piece: Piece; example?: boolean }) =>
  piece.letter ? (
    <LetterView piece={piece} letter={piece.letter} example={example} />
  ) : (
    <article className={`piece${piece.video || piece.photo ? '' : ' words-only'}`}>
      <Picture piece={piece} />
      <div className='card'>
        <a className='card-qr' href={piece.address} aria-label={`Open the page of ${piece.name}’s words`}>
          <img src={`/api/claims/${piece.id}/qr.svg`} alt='QR code to this page' width={142} height={142} />
        </a>
        {piece.stars ? (
          <span className='stars' role='img' aria-label={`${piece.stars} of 5 stars`}>
            {'★'.repeat(piece.stars)}
            <span className='rest'>{'★'.repeat(5 - piece.stars)}</span> <b>{piece.stars}.0</b>
          </span>
        ) : null}
        {piece.words && <p className='quote'>“{piece.words}”</p>}
        {!example && piece.drawnName && (
          <img className='ink' src={piece.drawnName} alt={`${piece.name}, drawn by hand`} />
        )}
        <div className='who'>
          <b>{piece.name}</b> on {piece.on.name}
          {!example && <SignerFacts piece={piece} />}
          <span>{piece.when}</span>
        </div>
      </div>
    </article>
  )
