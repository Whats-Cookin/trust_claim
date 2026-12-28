// A finished letter. Written here, it reads as text at any size; a PDF shows its pages.
import type { CSSProperties } from 'react'
import { Picture, SignerFacts } from './PieceView'
import type { Letter, Piece, Sheet } from './types'

/** The lines under the name, as the PDF has them (trust_claim_backend src/lib/letter/letter.ts roleLines). */
const roleLines = ({ title, org }: Sheet) =>
  [...title.split('\n'), org && !title.includes(org) ? org : ''].filter(Boolean)

/** A typed name as a signature, as large as its line allows. */
export const Script = ({ name }: { name: string }) => (
  <span className='script' aria-hidden='true' style={{ '--letters': Math.max(8, name.length) } as CSSProperties}>
    {name}
  </span>
)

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
  return (
    <div className='letter'>
      <div className='sheet'>
        <div className='head'>
          <div className='org'>
            {sheet.logo && <img src={sheet.logo} alt='' />}
            <strong dir='auto'>{sheet.org || piece.name}</strong>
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
              {roleLines(sheet).map(line => (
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
    {!example && (
      <div className='who'>
        <SignerFacts piece={piece} />
      </div>
    )}
  </article>
)

export default LetterView
