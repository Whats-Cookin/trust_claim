import axios from '../axiosInstance'
import { handleAuthSuccess, keepReturnPath, setIdentityHints } from './authUtils'

/** Trade Google's sign-in token for a session here. */
export const signInWithGoogle = async (credential: string): Promise<void> => {
  const {
    data: { accessToken, refreshToken }
  } = await axios.post('/auth/google', { googleAuthCode: credential })
  try {
    const claims = JSON.parse(atob(credential.split('.')[1]))
    setIdentityHints({ name: claims.name })
  } catch {
    /* no name in the token, leave it blank */
  }
  handleAuthSuccess({ accessToken, refreshToken })
}

/** Leave for the person's own Bluesky server. They come back to `returnTo`, or to the feed. */
export const goToBluesky = async (typed: string, returnTo?: string): Promise<void> => {
  const handle = typed.trim().replace(/^@/, '')
  setIdentityHints({ name: handle, link: `https://bsky.app/profile/${handle}` })
  const { data } = await axios.post('/auth/atproto/authorize', { handle })
  if (!data?.url) throw new Error('Bluesky sign-in is unavailable right now.')
  if (returnTo) keepReturnPath(returnTo)
  window.location.href = data.url
}
