import { useState } from 'react'
import {
  Box,
  Button,
  TextField,
  Typography,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  useTheme,
  useMediaQuery,
  Collapse
} from '@mui/material'
import { GoogleLogin } from '@react-oauth/google'
import { useForm } from 'react-hook-form'
import axios from '../../axiosInstance'
import { connectWallet, createDidFromAddress, walletSignIn } from '../../utils/web3Auth'
import { handleAuthSuccess, keepReturnPath, setIdentityHints } from '../../utils/authUtils'
import metaicon from '../../containers/Login/metamask-icon.svg'

interface QuickAuthProps {
  mode: 'banner' | 'dialog' | 'inline'
  onAuthenticated: () => void
  onDismiss?: () => void
  onSubmitAnonymous?: () => void
  /** Custom copy when `mode` is `dialog` */
  dialogTitle?: string
  dialogDescription?: string
  /**
   * When `mode` is `inline`, hide the MetaMask button (default true — matches platform feedback Figma).
   */
  inlineHideMetaMask?: boolean
  /** When `mode` is `inline`, show Google and Bluesky only, each by name. */
  inlineProvidersOnly?: boolean
  /** Path to come back to after Bluesky, which leaves this page to sign in. */
  returnTo?: string
  /** When `mode` is `dialog`, optionally hide MetaMask (e.g. platform feedback: Google + email only). */
  dialogHideMetaMask?: boolean
}

const QuickAuth = ({
  mode,
  onAuthenticated,
  onDismiss,
  onSubmitAnonymous,
  dialogTitle,
  dialogDescription,
  inlineHideMetaMask = true,
  inlineProvidersOnly = false,
  returnTo,
  dialogHideMetaMask = false
}: QuickAuthProps) => {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
  const [showEmail, setShowEmail] = useState(false)
  const [showBluesky, setShowBluesky] = useState(false)
  const [blueskyHandle, setBlueskyHandle] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm<{ email: string; password: string }>()

  const handleGoogleSuccess = async (credentialResponse: any) => {
    try {
      setLoading(true)
      setError(null)
      const {
        data: { accessToken, refreshToken }
      } = await axios.post('/auth/google', {
        googleAuthCode: credentialResponse.credential
      })
      try {
        const claims = JSON.parse(atob(credentialResponse.credential.split('.')[1]))
        setIdentityHints({ name: claims.name })
      } catch {
        /* no name in the token, leave it blank */
      }
      handleAuthSuccess({ accessToken, refreshToken })
      onAuthenticated()
    } catch (err) {
      console.error('Google auth error:', err)
      setError('Google sign-in failed. Try another method.')
    } finally {
      setLoading(false)
    }
  }

  const handleMetaMask = async () => {
    try {
      setLoading(true)
      setError(null)
      const address = await connectWallet()
      const did = createDidFromAddress(address)

      handleAuthSuccess({ ethAddress: address, did })

      try {
        const res = await walletSignIn(axios, address)
        if (res.data.accessToken) {
          handleAuthSuccess({
            accessToken: res.data.accessToken,
            refreshToken: res.data.refreshToken
          })
        }
      } catch {
        // Backend wallet auth optional — client-side signing still works
      }

      onAuthenticated()
    } catch (err) {
      console.error('Wallet error:', err)
      setError('Failed to connect wallet.')
    } finally {
      setLoading(false)
    }
  }

  // One field pair for both cases: someone arriving from an invite has no
  // account yet, and a login-only form is a dead end for them. Try to sign in,
  // and create the account if there isn't one.
  const onEmailSubmit = handleSubmit(async ({ email, password }) => {
    try {
      setLoading(true)
      setError(null)

      let tokens
      try {
        const { data } = await axios.post('/auth/login', { email, password })
        tokens = data
      } catch (loginErr: any) {
        if (loginErr?.response?.status === 500) throw loginErr
        try {
          const { data } = await axios.post('/auth/signup', { email, password })
          tokens = data
        } catch (signupErr: any) {
          // 409 means the address is taken, so the login above failed on the
          // password rather than on a missing account.
          if (signupErr?.response?.status === 409) {
            setError('That password doesn’t match this email.')
            return
          }
          throw signupErr
        }
      }

      handleAuthSuccess({ accessToken: tokens.accessToken, refreshToken: tokens.refreshToken })
      onAuthenticated()
    } catch (err) {
      console.error('Email auth error:', err)
      setError('Couldn’t sign you in. Please try again.')
    } finally {
      setLoading(false)
    }
  })

  const handleBluesky = async () => {
    const handle = blueskyHandle.trim().replace(/^@/, '')
    if (!handle) return setError('Enter your Bluesky handle.')
    try {
      setLoading(true)
      setError(null)
      setIdentityHints({ name: handle, link: `https://bsky.app/profile/${handle}` })
      const res = await axios.post('/auth/atproto/authorize', { handle })
      if (res.data?.url) {
        if (returnTo) keepReturnPath(returnTo)
        window.location.href = res.data.url
      } else setError('Bluesky sign-in is unavailable right now.')
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Bluesky sign-in failed.')
    } finally {
      setLoading(false)
    }
  }

  const hasMetaMask = typeof window.ethereum !== 'undefined' && (window.ethereum as any).isMetaMask

  const showMetaMaskButton =
    hasMetaMask && !(mode === 'inline' && inlineHideMetaMask) && !(mode === 'dialog' && dialogHideMetaMask)

  const authButtons = (
    <Box
      sx={{
        display: 'flex',
        flexDirection: mode === 'dialog' || mode === 'inline' ? 'column' : 'row',
        gap: mode === 'inline' ? '10px' : 2,
        alignItems: 'stretch',
        width: mode === 'inline' ? '100%' : 'auto'
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'stretch', gap: '8px', width: mode === 'inline' ? '100%' : 'auto' }}>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: mode === 'inline' ? '10px' : '8px',
            overflow: 'hidden',
            flex: mode === 'inline' ? 1 : 'none',
            minHeight: mode === 'inline' ? 42 : 'auto',
            border: mode === 'inline' ? '0.8px solid #CAD5E2' : 'none',
            bgcolor: mode === 'inline' ? '#fff' : 'transparent',
            boxSizing: 'border-box'
          }}
        >
          <GoogleLogin
            type='standard'
            size='medium'
            text='signin'
            shape='rectangular'
            onSuccess={handleGoogleSuccess}
            onError={() => setError('Google sign-in failed')}
          />
        </Box>
        <Button
          type='button'
          onClick={() => setShowBluesky(v => !v)}
          variant='outlined'
          disabled={loading}
          aria-label='Sign in with Bluesky'
          sx={{
            minWidth: 48,
            px: 1.5,
            minHeight: 42,
            fontSize: '20px',
            lineHeight: 1,
            borderColor: '#CAD5E2',
            borderRadius: '10px',
            ...(inlineProvidersOnly && { flex: 1, textTransform: 'none', fontSize: 15, color: '#314158', gap: 1 })
          }}
        >
          🦋{inlineProvidersOnly && ' Bluesky'}
        </Button>
      </Box>

      <Collapse in={showBluesky}>
        <Box sx={{ display: 'flex', gap: '8px', mt: 1 }}>
          <TextField
            size='small'
            placeholder='you.bsky.social'
            value={blueskyHandle}
            onChange={e => setBlueskyHandle(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                e.preventDefault()
                handleBluesky()
              }
            }}
            disabled={loading}
            sx={{ flex: 1, minWidth: 150 }}
          />
          <Button
            type='button'
            variant='contained'
            size='small'
            onClick={handleBluesky}
            disabled={loading}
            sx={{ textTransform: 'none', whiteSpace: 'nowrap', bgcolor: '#0085ff', '&:hover': { bgcolor: '#0066cc' } }}
          >
            {loading ? 'Connecting…' : 'Go'}
          </Button>
        </Box>
      </Collapse>

      {showMetaMaskButton && (
        <Button
          onClick={handleMetaMask}
          variant='outlined'
          disabled={loading}
          startIcon={<Box component='img' src={metaicon} alt='MetaMask' sx={{ width: 20, height: 20 }} />}
          sx={{ textTransform: 'none', borderColor: theme.palette.divider }}
        >
          MetaMask
        </Button>
      )}

      {mode === 'inline' && inlineProvidersOnly ? null : mode === 'inline' ? (
        <Button
          type='button'
          onClick={() => setShowEmail(!showEmail)}
          variant='outlined'
          disabled={loading}
          fullWidth
          sx={{
            textTransform: 'none',
            fontWeight: 500,
            fontSize: '14px',
            color: '#314158',
            borderColor: '#CAD5E2',
            borderRadius: '10px',
            minHeight: 42,
            py: 1
          }}
        >
          Continue with Email
        </Button>
      ) : (
        <Button onClick={() => setShowEmail(!showEmail)} variant='text' size='small' sx={{ textTransform: 'none' }}>
          {showEmail ? 'Hide' : 'Email sign-in'}
        </Button>
      )}
    </Box>
  )

  const emailForm = (
    <Collapse in={showEmail}>
      <Box
        component='form'
        onSubmit={onEmailSubmit}
        sx={{
          display: 'flex',
          gap: 1,
          mt: mode === 'inline' ? 1.5 : 1,
          flexWrap: 'wrap',
          alignItems: 'flex-start',
          width: mode === 'inline' ? '100%' : 'auto'
        }}
      >
        <TextField
          {...register('email', {
            required: 'Required',
            pattern: { value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i, message: 'Invalid email' }
          })}
          size='small'
          placeholder='Email'
          type='email'
          error={!!errors.email}
          helperText={errors.email?.message as string}
          sx={{ flex: 1, minWidth: 150 }}
        />
        <TextField
          {...register('password', { required: 'Required' })}
          size='small'
          placeholder='Password'
          type='password'
          error={!!errors.password}
          helperText={errors.password?.message as string}
          sx={{ flex: 1, minWidth: 150 }}
        />
        <Button
          type='submit'
          variant='contained'
          size='small'
          disabled={loading}
          sx={{ textTransform: 'none', mt: '3px' }}
        >
          Continue
        </Button>
      </Box>
    </Collapse>
  )

  if (mode === 'inline') {
    return (
      <Box sx={{ width: '100%' }}>
        {authButtons}
        {emailForm}
        {error && (
          <Typography variant='body2' color='error' sx={{ mt: 1.5 }}>
            {error}
          </Typography>
        )}
      </Box>
    )
  }

  if (mode === 'banner') {
    return (
      <Alert
        severity='info'
        sx={{
          '& .MuiAlert-message': { width: '100%' },
          mb: 2
        }}
      >
        <Typography variant='body2' sx={{ mb: 1, fontWeight: 600 }}>
          Signing in makes your endorsement stronger and links it to your identity.
        </Typography>
        {authButtons}
        {emailForm}
        {error && (
          <Typography variant='body2' color='error' sx={{ mt: 1 }}>
            {error}
          </Typography>
        )}
      </Alert>
    )
  }

  // Dialog mode
  return (
    <Dialog open onClose={onDismiss} maxWidth='sm' fullWidth fullScreen={isMobile}>
      <DialogTitle sx={{ fontWeight: 700 }}>{dialogTitle ?? 'Sign in to strengthen your endorsement'}</DialogTitle>
      <DialogContent>
        <Typography variant='body2' sx={{ mb: 2, color: theme.palette.text.secondary }}>
          {dialogDescription ?? 'A signed endorsement carries more weight. You can also submit without signing in.'}
        </Typography>
        {authButtons}
        {emailForm}
        {error && (
          <Typography variant='body2' color='error' sx={{ mt: 2 }}>
            {error}
          </Typography>
        )}
      </DialogContent>
      <DialogActions
        sx={{
          px: 3,
          pb: 2,
          justifyContent: onSubmitAnonymous ? 'space-between' : 'flex-end'
        }}
      >
        {onSubmitAnonymous ? (
          <Button onClick={onSubmitAnonymous} sx={{ textTransform: 'none', color: theme.palette.text.secondary }}>
            Submit without signing in
          </Button>
        ) : null}
        <Button onClick={onDismiss} sx={{ textTransform: 'none' }}>
          Cancel
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default QuickAuth
