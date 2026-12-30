// Take a finished piece anywhere: a picture, LinkedIn, their own website, a link.
import { useEffect, useRef, useState } from 'react'
import { badgeCode, badgeFrame } from '../utils/badge'
import { Icon } from './icons'
import { CopyButton, onPhone, share } from './sharing'
import type { Piece } from './types'

/** What they take with them: a letter as its PDF, anything else as a picture. */
const fileOf = ({ letter, picture, name, on }: Piece) =>
  letter
    ? { url: letter.pdf, name: letter.filename, type: 'application/pdf' }
    : { url: picture, name: `${name} on ${on.name}.png`.replace(/[\\/:*?"<>|]+/g, ' '), type: 'image/png' }
/** The browser's own print window, for a file. */
const print = (url: string) => {
  const frame = document.createElement('iframe')
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0'
  frame.src = url
  frame.onload = () => {
    try {
      frame.contentWindow?.print()
    } catch {
      window.open(url, '_blank', 'noopener')
    }
  }
  document.body.append(frame)
}
// Safari on iPhone and iPad saves a download where few people look; its share sheet has "Save Image".
const savesWithShareSheet = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)

/** `one`: what the view calls a piece. Its link is not the link to send, so the button names it. */
const Tools = ({ piece, one }: { piece: Piece; one: string }) => {
  const [website, setWebsite] = useState(false)
  const file = useRef<File>()
  const kept = fileOf(piece)

  useEffect(() => {
    if (!savesWithShareSheet() || !navigator.canShare) return
    // The share sheet opens only right after a tap, so the picture is fetched before one.
    fetch(kept.url)
      .then(res => (res.ok ? res.blob() : Promise.reject(res.status)))
      .then(blob => {
        file.current = new File([blob], kept.name, { type: kept.type })
      })
      .catch(() => undefined)
  }, [kept.url])

  return (
    <>
      <div className='take'>
        <a
          href={kept.url}
          download={kept.name}
          onClick={event => {
            if (!file.current || !navigator.canShare?.({ files: [file.current] })) return
            event.preventDefault()
            share({ files: [file.current] })
          }}
        >
          <Icon name='download' />
          {piece.letter ? 'PDF' : 'Download'}
        </a>
        {piece.letter && !onPhone() && (
          <button type='button' onClick={() => print(kept.url)}>
            <Icon name='print' />
            Print
          </button>
        )}
        <a
          href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(piece.address)}`}
          target='_blank'
          rel='noopener noreferrer'
        >
          <Icon name='linkedin' />
          LinkedIn
        </a>
        {!piece.letter && (
          <button type='button' aria-expanded={website} onClick={() => setWebsite(open => !open)}>
            <Icon name='code' />
            Your website
          </button>
        )}
        <CopyButton text={piece.address} className='' icon='link'>
          Link to this {one}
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
            <CopyButton text={badgeFrame(piece.id)} className='as-link'>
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
