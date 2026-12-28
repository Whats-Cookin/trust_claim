import { GoogleOAuthProvider } from '@react-oauth/google'
import QuickAuth from '../components/QuickAuth'
import { GOOGLE_CLIENT_ID } from '../utils/settings'

const SignIn = ({ returnTo, onSignedIn }: { returnTo: string; onSignedIn: () => void }) => (
  <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
    <QuickAuth mode='inline' inlineProvidersOnly returnTo={returnTo} onAuthenticated={onSignedIn} />
  </GoogleOAuthProvider>
)

export default SignIn
