import { useState } from 'react'
import { Icon } from './icons'
import { askedOn, ownPage } from './keys'
import type { View } from './types'
import { capital } from './words'

/** To the page where people ask. Whoever asked on this device has a page there, named for who they asked for. */
const AskLink = ({ view, className }: { view: View; className?: string }) => {
  const [own] = useState(() => askedOn(view.route))
  const { yourself, many } = view.words
  return own ? (
    <a className={className} href={ownPage(view.route, own.token)}>
      <Icon name='user' />
      {capital(many)} for {own.name}
    </a>
  ) : (
    <a className={className} href={`/${view.route}`}>
      <Icon name='plus' />
      {yourself}
    </a>
  )
}

export default AskLink
