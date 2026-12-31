// The <linked-badge> web component of a finished piece, as it looks on a page, and the code for it.
import { useEffect } from 'react'
import { badgeCode, badgeFrame } from '../utils/badge'
import { BACKEND_BASE_URL } from '../utils/settings'
import { CopyButton } from './sharing'

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      'linked-badge': React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & {
        'claim-id': string | number
        layout?: string
        theme?: string
        'api-base'?: string
      }
    }
  }
}

const Embed = ({ id }: { id: number }) => {
  useEffect(() => {
    if (customElements.get('linked-badge') || document.querySelector('script[src="/badge.js"]')) return
    const script = document.createElement('script')
    script.src = '/badge.js'
    document.head.append(script)
  }, [])
  return (
    <section className='embed'>
      <h2 className='heading small'>On a web page</h2>
      <linked-badge claim-id={id} layout='row' api-base={BACKEND_BASE_URL} />
      <div className='ways'>
        <CopyButton text={badgeCode(id)} icon='code'>
          Copy the code
        </CopyButton>
        <CopyButton text={badgeFrame(id)} icon='copy'>
          Copy as an iframe
        </CopyButton>
      </div>
    </section>
  )
}

export default Embed
