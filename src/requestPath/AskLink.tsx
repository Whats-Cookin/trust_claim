import { useState } from 'react'
import { Icon } from './icons'
import { askedOn, ownPage } from './keys'
import type { View } from './types'

/** To the page where people ask. Someone who asked on this device has their own page there, so it says that. */
const AskLink = ({ view, className }: { view: View; className?: string }) => {
  const [own] = useState(() => askedOn(view.route))
  const { yourself, many } = view.words
  return own ? (
    <a className={className} href={ownPage(view.route, own.token)}>
      <Icon name='user' />
      Your {many}
    </a>
  ) : (
    <a className={className} href={`/${view.route}`}>
      <Icon name='plus' />
      {yourself}
    </a>
  )
}

export default AskLink
