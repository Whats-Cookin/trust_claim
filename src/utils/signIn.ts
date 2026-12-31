import axios from '../axiosInstance'
import { handleAuthSuccess, keepReturnPath, setIdentityHints } from './authUtils'
import { connectWallet, createDidFromAddress, walletSignIn } from './web3Auth'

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

/** The wallet in this browser signs a one-time message; nothing is paid. */
export const signInWithWallet = async (): Promise<void> => {
  const address = await connectWallet()
  const { data } = await walletSignIn(axios, address)
  handleAuthSuccess({
    accessToken: data.accessToken,
    refreshToken: data.refreshToken,
    ethAddress: address,
    did: createDidFromAddress(address)
  })
}
