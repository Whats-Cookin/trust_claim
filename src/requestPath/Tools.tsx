// Take a finished piece anywhere: a picture, LinkedIn, their own website, a link.
import { useEffect, useRef, useState } from 'react'
import Embed from './Embed'
import { Icon } from './icons'
import { CopyButton, LinkedIn, onPhone, share } from './sharing'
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

/** `one`: what the view calls a piece. Its link is not the link to send, so the button names it.
 *  `embedShown`: the page has it for a web page already. */
const Tools = ({ piece, one, embedShown }: { piece: Piece; one: string; embedShown?: boolean }) => {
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
        <LinkedIn address={piece.address} />
        {!piece.letter && !embedShown && (
          <button type='button' aria-expanded={website} onClick={() => setWebsite(open => !open)}>
            <Icon name='code' />
            Your website
          </button>
        )}
        <CopyButton text={piece.address} className='' icon='link'>
          Link to this {one}
        </CopyButton>
      </div>
      {website && <Embed id={piece.id} />}
    </>
  )
}

export default Tools
