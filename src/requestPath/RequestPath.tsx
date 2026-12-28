// The request path: ask, send, answer, keep. The server says which page this is and which view
// it belongs to; every word that differs between views comes with the view.
import logo from '../assets/logolinkedtrust.svg'
import type { CSSProperties } from 'react'
import { WEBSITE } from '../utils/settings'
import { askerKey } from './keys'
import type { Page, View } from './types'
import Ask from './Ask'
import AskLink from './AskLink'
import Asker from './Asker'
import Finished from './Finished'
import Write from './Write'
import './fonts/fonts.css'
import './style.css'
import './letter.css'

const Gone = ({ title, view }: { title: string; view: View }) => (
  <main className='middle'>
    <h1 className='heading'>{title}</h1>
    <p>Ask whoever sent it for a new one.</p>
    <div className='after'>
      <AskLink view={view} className='button plain' />
    </div>
  </main>
)

const Screen = ({ page }: { page: Page }) => {
  const { view } = page
  if (page.page === 'ask') return <Ask view={view} example={page.example} />
  if (page.page === 'piece') return <Finished view={view} piece={page.piece} emailCodes={page.emailCodes} />
  if (page.page === 'gone') return <Gone title='This link isn’t working' view={view} />

  const key = askerKey(page)
  const asGuest = new URLSearchParams(window.location.search).has('as-guest')
  if (key && !asGuest) return <Asker page={page} accessKey={key} />
  if (page.expired) return <Gone title='This link has expired' view={view} />
  return <Write page={page} preview={!!key && asGuest} />
}

/** The view's own colors, for style.css. */
const colors = ({ look }: View) =>
  ({ '--paper': look.paper, '--panel': look.panel, '--mark': look.mark, '--tile': look.tile } as CSSProperties)

const RequestPath = ({ page }: { page: Page }) => (
  <div className='rq' style={colors(page.view)}>
    <header>
      {/* As on the website. Its buttons for these pages take someone who already asked to their own. */}
      <a className='logo-link' href={WEBSITE} aria-label='LinkedTrust'>
        <img src={logo} alt='' width={28} height={28} />
        Linked<span>Trust</span>
      </a>
    </header>
    <Screen page={page} />
  </div>
)

export default RequestPath
