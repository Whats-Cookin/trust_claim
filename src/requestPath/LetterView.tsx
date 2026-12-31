// A finished letter. Written here, it reads as text at any size; a PDF shows its pages.
import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { AsPer } from './AsPer'
import { Picture, SignerFacts } from './PieceView'
import type { Letter, Piece, Sheet } from './types'

/** A typed name as a signature, as large as its line allows. */
export const Script = ({ name }: { name: string }) => (
  <span className='script' aria-hidden='true' style={{ '--letters': Math.max(8, name.length) } as CSSProperties}>
    {name}
  </span>
)

// As many times wider than high as makes it a whole letterhead (trust_claim_backend src/lib/letter/files.ts).
const BANNER = 4
/** Whether a picture is a logo, or a whole letterhead to show across the page. */
export const useBanner = (src: string | null): boolean => {
  const [banner, setBanner] = useState(false)
  useEffect(() => {
    if (!src) return setBanner(false)
    const picture = new Image()
    picture.onload = () => setBanner(picture.naturalWidth / picture.naturalHeight >= BANNER)
    picture.src = src
  }, [src])
  return banner
}

export const Pages = ({ pages, href }: { pages: Letter['pages']; href?: string }) => (
  <div className='letter-pages'>
    {pages.map(({ src, width, height, text }, i) => {
      const page = <img src={src} width={width} height={height} alt={text || `Page ${i + 1}`} />
      return href ? (
        <a key={src} href={href} target='_blank' rel='noopener noreferrer'>
          {page}
        </a>
      ) : (
        <div key={src}>{page}</div>
      )
    })}
  </div>
)

const SheetView = ({ piece, letter, sheet }: { piece: Piece; letter: Letter; sheet: Sheet }) => {
  const contact = [sheet.place, sheet.web, sheet.mail].filter(Boolean)
  const banner = useBanner(sheet.logo)
  return (
    <div className='letter'>
      <div className='sheet'>
        {banner && <img className='banner' src={sheet.logo as string} alt='' />}
        <div className='head'>
          <div className='org'>
            {sheet.logo && !banner && <img src={sheet.logo} alt='' />}
            <strong dir='auto'>{sheet.org || (banner ? '' : piece.name)}</strong>
          </div>
          {contact.length > 0 && (
            <div className='contact'>
              {contact.map(line => (
                <span key={line}>{line}</span>
              ))}
            </div>
          )}
        </div>
        <div className='body'>
          <p>{piece.when}</p>
          <p>
            <b dir='auto'>{sheet.heading}</b>
          </p>
          {sheet.greeting && <p dir='auto'>{sheet.greeting}</p>}
          {piece.words.split(/\n\s*\n/).map((paragraph, i) => (
            <p key={i} dir='auto'>
              {paragraph}
            </p>
          ))}
          {sheet.closing && <p dir='auto'>{sheet.closing}</p>}
          {letter.ink ? (
            <img className='drawn' src={letter.ink} alt={`${piece.name}, drawn by hand`} />
          ) : (
            <Script name={piece.name} />
          )}
          <div className='sign'>
            <div>
              <b>{piece.name}</b>
              {sheet.title.split('\n').map(line => (
                <span key={line}>{line}</span>
              ))}
            </div>
            <a className='letter-qr' href={piece.address} aria-label='Open the page of this letter'>
              <img src={`/api/claims/${piece.id}/qr.svg`} alt='QR code to this page' width={96} height={96} />
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}

const LetterView = ({ piece, letter, example }: { piece: Piece; letter: Letter; example?: boolean }) => (
  <article className='letter-piece'>
    {letter.sheet ? (
      <SheetView piece={piece} letter={letter} sheet={letter.sheet} />
    ) : (
      <Pages pages={letter.pages} href={letter.pdf} />
    )}
    {!example && piece.video && <Picture piece={piece} />}
    <AsPer piece={piece} example={example} />
    {!example && (
      <div className='who'>
        <SignerFacts piece={piece} />
      </div>
    )}
  </article>
)

export default LetterView
