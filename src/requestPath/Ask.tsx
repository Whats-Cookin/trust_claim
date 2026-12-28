import { useEffect, useState } from 'react'
import { createRequest } from './api'
import { Icon } from './icons'
import { askedOn, JUST_MADE } from './keys'
import NameAndLink from './NameAndLink'
import { PieceView } from './PieceView'
import type { Piece, View } from './types'

const Ask = ({ view, example }: { view: View; example: Piece | null }) => {
  const { words } = view
  // Someone who already has a link comes back to it and to their answers.
  const [asked] = useState(() =>
    new URLSearchParams(window.location.search).has('new') ? undefined : askedOn(view.route)
  )

  useEffect(() => {
    if (asked) window.location.replace(`/${view.route}/${asked.token}`)
  }, [asked, view.route])
  if (asked) return null

  const send = async (name: string, link: string) => {
    const { token, key } = await createRequest(view.route, name, link)
    window.location.replace(`/${view.route}/${token}?${JUST_MADE}#${key}`)
  }

  return (
    <main className={example ? 'start' : 'start alone'}>
      <div className='ask'>
        <h1>
          {words.title} <span className='fade-word'>{words.titleWord}</span>
        </h1>
        <p className='sub'>{words.line}</p>
        <ol className='steps'>
          {words.steps.map(step => (
            <li key={step.text}>
              <span className='tile'>
                <Icon name={step.icon} />
              </span>
              {step.text}
            </li>
          ))}
        </ol>
        <NameAndLink view={view} button='Get my link' onSend={send} />
      </div>
      {example && (
        <div className='example'>
          <PieceView piece={example} example />
        </div>
      )}
    </main>
  )
}

export default Ask
