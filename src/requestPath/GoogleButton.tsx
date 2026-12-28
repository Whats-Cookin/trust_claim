import { useLayoutEffect, useRef, useState } from 'react'
import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google'
import { GOOGLE_CLIENT_ID } from '../utils/settings'
import { signInWithGoogle } from '../utils/signIn'

// Google draws the button that says "Sign in with Google" no narrower than this.
const NARROWEST = 187

/** Google's own button, as wide as its place among the choices. One tap opens Google. */
const GoogleButton = ({ onSignedIn, onProblem }: { onSignedIn: () => void; onProblem: () => void }) => {
  const [ready, setReady] = useState(false)
  const [width, setWidth] = useState(0)
  const place = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => setWidth(Math.floor(place.current?.offsetWidth ?? 0)), [ready])

  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID} onScriptLoadSuccess={() => setReady(true)}>
      <div ref={place} className='google' hidden={!ready}>
        {ready && width > 0 && (
          <GoogleLogin
            key={width}
            type='standard'
            size='large'
            text='signin_with'
            locale='en'
            shape='rectangular'
            logo_alignment='center'
            width={String(Math.max(width, NARROWEST))}
            containerProps={{
              style: { transform: `scale(${Math.min(1, width / NARROWEST)})`, transformOrigin: '0 50%' }
            }}
            onSuccess={({ credential }) =>
              credential ? signInWithGoogle(credential).then(onSignedIn, onProblem) : onProblem()
            }
            onError={onProblem}
          />
        )}
      </div>
    </GoogleOAuthProvider>
  )
}

export default GoogleButton
