// Take a finished piece anywhere: a picture, LinkedIn, their own website, a link.
import { useEffect, useRef, useState } from 'react'
import { badgeCode, badgeFrame } from '../utils/badge'
import { Icon } from './icons'
import { CopyButton, share } from './sharing'
import type { Piece } from './types'

const fileName = (piece: Piece) => `${piece.name} on ${piece.on.name}.png`.replace(/[\\/:*?"<>|]+/g, ' ')
// Safari on iPhone and iPad saves a download where few people look; its share sheet has "Save Image".
const savesWithShareSheet = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)

const Tools = ({ piece }: { piece: Piece }) => {
  const [website, setWebsite] = useState(false)
  const file = useRef<File>()

  useEffect(() => {
    if (!savesWithShareSheet() || !navigator.canShare) return
    // The share sheet opens only right after a tap, so the picture is fetched before one.
    fetch(piece.picture)
      .then(res => (res.ok ? res.blob() : Promise.reject(res.status)))
      .then(blob => {
        file.current = new File([blob], fileName(piece), { type: 'image/png' })
      })
      .catch(() => undefined)
  }, [piece.picture])

  return (
    <>
      <div className='take'>
        <a
          href={piece.picture}
          download={fileName(piece)}
          onClick={event => {
            if (!file.current || !navigator.canShare?.({ files: [file.current] })) return
            event.preventDefault()
            share({ files: [file.current] })
          }}
        >
          <Icon name='download' />
          Download
        </a>
        <a
          href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(piece.address)}`}
          target='_blank'
          rel='noopener noreferrer'
        >
          <Icon name='linkedin' />
          LinkedIn
        </a>
        <button type='button' aria-expanded={website} onClick={() => setWebsite(open => !open)}>
          <Icon name='code' />
          Your website
        </button>
        <CopyButton text={piece.address} className='' icon='link'>
          Copy link
        </CopyButton>
      </div>
      {website && (
        <div className='box form website'>
          <label>
            Paste this into your page
            <textarea
              className='input code'
              readOnly
              rows={4}
              value={badgeCode(piece.id)}
              onFocus={e => e.target.select()}
            />
          </label>
          <CopyButton text={badgeCode(piece.id)} className='button'>
            Copy
          </CopyButton>
          <p className='note'>
            <CopyButton text={badgeFrame(piece.id)} className='as-link' icon=''>
              Copy it as an iframe
            </CopyButton>
            <span>for sites that block scripts</span>
          </p>
        </div>
      )}
    </>
  )
}

export default Tools
