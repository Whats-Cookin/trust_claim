import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import axios from '../axiosInstance'

const PAGES: Record<string, string> = {
  '/feed': 'Latest claims',
  '/login': 'Log in',
  '/register': 'Register',
  '/terms': 'Terms',
  '/privacy': 'Privacy',
  '/claim': 'New claim',
  '/rate': 'Rate',
  '/validate': 'Validate',
  '/mine': 'My claims',
  '/at': 'Claims on Bluesky',
  '/wall': 'Endorsements',
  '/request-rating': 'Ask for a rating',
  '/request-testimonial': 'Ask for a testimonial',
  '/request-endorsement': 'Ask for an endorsement'
}
const CLAIM = /^\/(?:claims|report|explore|certificate|present|e|endorse-request)\/(\d+)$/

/** The tab's title follows the page. A page the server sent came with its own. */
const PageTitle = () => {
  const { pathname } = useLocation()
  const first = useRef(true)

  useEffect(() => {
    const fromServer = first.current && document.title !== 'Linked Trust'
    first.current = false
    if (fromServer) return
    const claim = CLAIM.exec(pathname)
    if (!claim) {
      document.title = PAGES[pathname] ? `${PAGES[pathname]} | LinkedTrust` : 'Linked Trust'
      return
    }
    let here = true
    axios
      .get(`/api/page-title/${claim[1]}`)
      .then(({ data }) => {
        if (here) document.title = data.title
      })
      .catch(() => undefined)
    return () => {
      here = false
    }
  }, [pathname])
  return null
}

export default PageTitle
