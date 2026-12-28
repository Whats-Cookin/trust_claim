import { useState } from 'react'
import { Icon } from './icons'
import { askedOn } from './keys'
import type { View } from './types'

/** To the page where people ask. Someone who asked on this device has their own page there, so it says that. */
const AskLink = ({ view, className }: { view: View; className?: string }) => {
  const [own] = useState(() => askedOn(view.route))
  const { title, titleWord, many } = view.words
  return own ? (
    <a className={className} href={`/${view.route}/${own.token}`}>
      <Icon name='user' />
      Your {many}
    </a>
  ) : (
    <a className={className} href={`/${view.route}`}>
      <Icon name='plus' />
      {title} {titleWord} yourself
    </a>
  )
}

export default AskLink
