import React, { useEffect, useCallback, useState } from 'react'
import axios from '../../axiosInstance'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { connectWallet, createDidFromAddress, walletSignIn } from '../../utils/web3Auth'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import MuiLink from '@mui/material/Link'
import GitHubIcon from '@mui/icons-material/GitHub'
import metaicon from './metamask-icon.svg'
import styles from './styles'
import ILoginProps from './types'
// Ceramic imports removed
import { useQueryParams } from '../../hooks'
import { GITHUB_CLIENT_ID, BACKEND_BASE_URL } from '../../utils/settings'
import { useForm } from 'react-hook-form'
import { useTheme, TextField, IconButton, useMediaQuery } from '@mui/material'
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import CloseIcon from '@mui/icons-material/Close'
import loginIllustration from '../../assets/images/loginIllustration.svg'
import formBackgrounddark from '../../assets/images/formBackgrounddark.svg'
import formBackgroundlight from '../../assets/images/formBackgroundlight.svg'
import DayNightToggle from 'react-day-and-night-toggle'
import MobileLogin from './MobileLogin'
import { GoogleLogin } from '@react-oauth/google'
import { handleAuthSuccess, captureOidcFlow, maybeCompleteOidcLogin, takeReturnPath } from '../../utils/authUtils'

const githubUrl = `https://github.com/login/oauth/authorize?client_id=${GITHUB_CLIENT_ID}&scope=read:user%20user:email`
const Login = ({ toggleSnackbar, setSnackbarMessage, setLoading, toggleTheme, isDarkMode }: ILoginProps) => {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('md'))
  const location = useLocation()
  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm()

  const navigate = useNavigate()

  const handleAuth = useCallback(
    async (accessToken: string, refreshToken: string) => {
      handleAuthSuccess({ accessToken, refreshToken })
      setLoading(false)
      // In the "Sign in with LinkedTrust" OIDC flow this returns the browser to
      // the relying-party app instead of navigating into LinkedTrust.
      if (await maybeCompleteOidcLogin(accessToken)) return
      const returnPath = takeReturnPath()
      if (returnPath) return window.location.replace(returnPath)
      navigate(location.state?.from || '/')
    },
    [location.state?.from, navigate, setLoading]
  )

  const queryParams = useQueryParams()
  const githubAuthCode = queryParams.get('code')
  // Bluesky sign-in returns tokens in the URL fragment so they stay out of logs.
  const hashParams = new URLSearchParams(window.location.hash.slice(1))
  const accessToken = hashParams.get('accessToken') || queryParams.get('accessToken')
  const refreshToken = hashParams.get('refreshToken') || queryParams.get('refreshToken')
  if (hashParams.get('accessToken'))
    window.history.replaceState(null, '', window.location.pathname + window.location.search)

  // Persist OIDC flow params on first arrival, before any external login round-trip.
  useEffect(() => {
    captureOidcFlow(queryParams)
  }, [])

  useEffect(() => {
    if (accessToken && refreshToken) {
      handleAuth(accessToken, refreshToken)
      return
    }
    // They turned back at Bluesky: to the page they were on, as they left it.
    const leftFrom = queryParams.get('error') === 'atproto_auth_failed' ? takeReturnPath() : null
    if (leftFrom) window.location.replace(leftFrom.split('?signed-in')[0])
  }, [])

  useEffect(() => {
    if (githubAuthCode) {
      const githubAuthUrl = '/auth/github'
      axios
        .post(githubAuthUrl, { code: githubAuthCode, client_id: GITHUB_CLIENT_ID })
        .then(res => {
          const { accessToken, refreshToken } = res.data
          handleAuth(accessToken, refreshToken)
        })
        .catch(err => {
          setLoading(false)
          toggleSnackbar(true)
          setSnackbarMessage(err.message)
          console.error(err.message)
        })
    }
  }, [])

  const handleWalletAuth = async () => {
    try {
      const address = await connectWallet()
      const did = createDidFromAddress(address)

      // Store wallet info
      handleAuthSuccess({
        ethAddress: address,
        did: did
      })

      // Optional: Send to backend to create/verify account
      try {
        const res = await walletSignIn(axios, address)
        if (res.data.accessToken) {
          handleAuthSuccess({
            accessToken: res.data.accessToken,
            refreshToken: res.data.refreshToken
          })
        }
      } catch (backendError) {
        // Backend auth is optional - can still use client-side signing
        console.log('Backend wallet auth not available, using client-side only')
      }

      navigate(location.state?.from || '/')
    } catch (e) {
      console.error('Wallet auth error:', e)
      toggleSnackbar(true)
      setSnackbarMessage('Failed to connect wallet')
    }
  }

  const handleMetamaskAuth = (event: { preventDefault: () => void }) => {
    event.preventDefault()
    handleWalletAuth()
  }

  const [blueskyHandle, setBlueskyHandle] = useState('')
  const [showBlueskyInput, setShowBlueskyInput] = useState(false)
  const [blueskyLoading, setBlueskyLoading] = useState(false)

  const handleBlueskyAuth = async () => {
    if (!blueskyHandle.trim()) {
      toggleSnackbar(true)
      setSnackbarMessage('Enter your Bluesky handle')
      return
    }
    try {
      setBlueskyLoading(true)
      const res = await axios.post('/auth/atproto/authorize', {
        handle: blueskyHandle.trim()
      })
      if (res.data.url) {
        window.location.href = res.data.url
      }
    } catch (e: any) {
      setBlueskyLoading(false)
      toggleSnackbar(true)
      setSnackbarMessage(e.response?.data?.error || 'Bluesky login failed')
    }
  }

  const onSubmit = handleSubmit(async ({ email, password }) => {
    try {
      if (!email || !password) {
        toggleSnackbar(true)
        setSnackbarMessage('Both email and password are required fields.')
      } else {
        setLoading(true)
        const loginUrl = '/auth/login'
        const data = { email, password }
        const {
          data: { accessToken, refreshToken }
        } = await axios.post(loginUrl, data)
        handleAuth(accessToken, refreshToken)
        if (location.state?.from) {
          navigate(location.state?.from)
        }
      }
    } catch (err: any) {
      setLoading(false)
      toggleSnackbar(true)
      setSnackbarMessage('User not Found!')
      console.error('Error: ', err?.message)
    }
  })

  if (isMobile) {
    return <MobileLogin {...{ toggleSnackbar, setSnackbarMessage, setLoading, toggleTheme, isDarkMode }} />
  }

  const hasMetamask = typeof window.ethereum !== 'undefined' && window.ethereum.isMetaMask

  return (
    <Box
      sx={{
        zIndex: 2,
        width: '100%',
        maxWidth: '1208px',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh'
      }}
    >
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          margin: 'auto',
          flexDirection: 'column',
          paddingRight: '110px',
          boxSizing: 'content-box'
        }}
      >
        <form onSubmit={onSubmit}>
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              rowGap: 2,
              width: '71.528vw',
              maxWidth: '1030px',
              minWidth: '742.003px',
              height: '64.258vh',
              maxHeight: '658px',
              minHeight: '600px',
              zIndex: 20,
              borderRadius: '10px',
              position: 'relative',
              backgroundImage: `url(${isDarkMode ? formBackgrounddark : formBackgroundlight})`,
              backgroundRepeat: 'no-repeat',
              backgroundSize: 'cover',
              backgroundPositionY: 'center',
              backgroundPositionX: 'center'
            }}
          >
            <Box
              sx={{
                position: 'absolute',
                width: '28.889vw',
                maxWidth: '416px',
                minWidth: '300px',
                height: '53.613vh',
                maxHeight: '550px',
                minHeight: '500px',
                top: '8.359%',
                right: '-16.893%',
                borderRadius: '30px',
                opacity: '1',
                zIndex: 200,
                backgroundImage: `url(${loginIllustration})`,
                backgroundRepeat: 'no-repeat',
                backgroundSize: 'cover',
                backgroundPositionY: 'center',
                backgroundPositionX: 'center'
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  position: 'absolute',
                  bottom: '20px',
                  right: '30px'
                }}
              >
                <DayNightToggle onChange={toggleTheme} checked={isDarkMode} size={35} />
              </Box>
            </Box>
            <Box
              sx={{
                width: '5.176vw',
                minWidth: '45px',
                maxWidth: '60px',
                height: '5.176vw',
                minHeight: '45px',
                maxHeight: '60px',
                background: theme.palette.stars,
                zIndex: 20,
                borderRadius: '50%',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                position: 'absolute',
                top: -25,
                left: -25
              }}
            >
              <Link to='/feed' style={{ textDecoration: 'none' }}>
                <IconButton
                  sx={{
                    color: '#fff',
                    zIndex: 30
                  }}
                >
                  <CloseIcon />
                </IconButton>
              </Link>
            </Box>

            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                rowGap: 4,
                width: '37.573%',
                minWidth: '300px',
                maxWidth: '387px',
                height: '77.508%',
                minHeight: '470px',
                maxHeight: '510px',
                textAlign: 'center',
                ml: '202px',
                mt: '72px'
              }}
            >
              <Typography
                variant='h5'
                sx={{
                  color: theme.palette.texts,
                  textAlign: 'center',
                  fontWeight: 'bold',
                  fontSize: '2.5rem'
                }}
              >
                Sign in
              </Typography>

              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'row',
                  gap: '20px',
                  alignItems: 'center',
                  m: 'auto',
                  flexWrap: 'wrap',
                  justifyContent: 'center'
                }}
              >
                {/* Google */}
                <Box
                  sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: theme.palette.buttontext,
                    backgroundColor: theme.palette.formBackground,
                    cursor: 'pointer',
                    boxShadow: '0px 1px 5px #ffffff20',
                    borderRadius: '50%',
                    width: '72px',
                    height: '72px'
                  }}
                >
                  <GoogleLogin
                    type='icon'
                    shape='circle'
                    onSuccess={async credentialResponse => {
                      try {
                        const {
                          data: { accessToken, refreshToken }
                        } = await axios.post('/auth/google', {
                          googleAuthCode: credentialResponse.credential
                        })
                        handleAuth(accessToken, refreshToken)
                      } catch (err) {
                        console.error('Google auth error:', err)
                        toggleSnackbar(true)
                        setSnackbarMessage('Google authentication failed')
                      }
                    }}
                    onError={() => {
                      console.log('Login Failed')
                    }}
                  />
                </Box>
                {/* GitHub */}
                <Box
                  sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: theme.palette.buttontext,
                    backgroundColor: theme.palette.formBackground,
                    cursor: 'pointer',
                    boxShadow: '0px 1px 5px #ffffff20',
                    borderRadius: '50%',
                    width: '72px',
                    height: '72px'
                  }}
                >
                  <MuiLink href={githubUrl} sx={{ color: theme.palette.texts }}>
                    <GitHubIcon sx={{ fontSize: '44px' }} />
                  </MuiLink>
                </Box>
                {/* Bluesky */}
                <Box
                  onClick={() => setShowBlueskyInput(!showBlueskyInput)}
                  sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: theme.palette.buttontext,
                    backgroundColor: showBlueskyInput ? theme.palette.pageBackground : theme.palette.formBackground,
                    cursor: 'pointer',
                    boxShadow: '0px 1px 5px #ffffff20',
                    borderRadius: '50%',
                    width: '72px',
                    height: '72px',
                    transition: 'background-color 0.2s'
                  }}
                >
                  <Typography sx={{ fontSize: '32px', fontWeight: 700, color: '#0085ff', lineHeight: 1 }}>
                    🦋
                  </Typography>
                </Box>
                {/* MetaMask — only if installed */}
                {hasMetamask && (
                  <Box
                    onClick={handleMetamaskAuth}
                    sx={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: theme.palette.buttontext,
                      backgroundColor: theme.palette.formBackground,
                      cursor: 'pointer',
                      boxShadow: '0px 1px 5px #ffffff20',
                      borderRadius: '50%',
                      width: '72px',
                      height: '72px'
                    }}
                  >
                    <Box component='img' src={metaicon} alt='MetaMask' sx={{ width: '30px' }} />
                  </Box>
                )}
              </Box>
              {/* Bluesky handle input */}
              {showBlueskyInput && (
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mt: 1, width: '100%' }}>
                  <TextField
                    fullWidth
                    size='small'
                    placeholder='your-handle.bsky.social'
                    value={blueskyHandle}
                    onChange={e => setBlueskyHandle(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        handleBlueskyAuth()
                      }
                    }}
                    disabled={blueskyLoading}
                    sx={{
                      backgroundColor: theme.palette.formBackground,
                      '& .MuiOutlinedInput-root': {
                        color: theme.palette.darkinputtext,
                        '& fieldset': { borderColor: theme.palette.darkinputtext + '40' }
                      },
                      '& .MuiInputBase-input::placeholder': { color: theme.palette.darkinputtext, opacity: 0.6 }
                    }}
                  />
                  <Button
                    variant='contained'
                    onClick={handleBlueskyAuth}
                    disabled={blueskyLoading}
                    sx={{
                      textTransform: 'none',
                      whiteSpace: 'nowrap',
                      backgroundColor: '#0085ff',
                      '&:hover': { backgroundColor: '#0066cc' }
                    }}
                  >
                    {blueskyLoading ? 'Connecting…' : 'Sign in'}
                  </Button>
                </Box>
              )}
              <TextField
                {...register('email', {
                  required: 'Email is required',
                  pattern: {
                    value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                    message: 'Invalid email address'
                  }
                })}
                label={
                  <React.Fragment>
                    <EmailOutlinedIcon sx={{ mr: 1 }} />
                    Email
                  </React.Fragment>
                }
                InputLabelProps={{
                  sx: {
                    display: 'flex',
                    alignItems: 'center'
                  }
                }}
                sx={{
                  ...styles.inputField,
                  backgroundColor: theme.palette.formBackground,
                  '& .MuiFilledInput-root': {
                    backgroundColor: theme.palette.formBackground
                  },
                  '& .MuiInputLabel-root': {
                    color: theme.palette.darkinputtext
                  },
                  '& .MuiFilledInput-input': {
                    color: theme.palette.darkinputtext
                  },
                  '& .MuiFilledInput-underline:before': {
                    borderBottomColor: theme.palette.darkinputtext
                  },
                  '& .MuiFilledInput-underline:after': {
                    borderBottomColor: theme.palette.darkinputtext
                  },
                  '& .MuiFormHelperText-root': {
                    color: theme.palette.darkinputtext
                  }
                }}
                fullWidth
                variant='filled'
                type='email'
                helperText={(errors.email?.message as string) || ''}
                error={!!errors.email}
              />
              <TextField
                {...register('password', {
                  required: 'Password is required'
                })}
                fullWidth
                label={
                  <React.Fragment>
                    <LockOutlinedIcon sx={{ mr: 1 }} />
                    Password
                  </React.Fragment>
                }
                InputLabelProps={{
                  sx: {
                    display: 'flex',
                    alignItems: 'center'
                  }
                }}
                sx={{
                  ...styles.inputField,
                  backgroundColor: theme.palette.formBackground,
                  '& .MuiFilledInput-root': {
                    backgroundColor: theme.palette.formBackground
                  },
                  '& .MuiInputLabel-root': {
                    color: theme.palette.darkinputtext
                  },
                  '& .MuiFilledInput-input': {
                    color: theme.palette.darkinputtext
                  },
                  '& .MuiFilledInput-underline:before': {
                    borderBottomColor: theme.palette.darkinputtext
                  },
                  '& .MuiFilledInput-underline:after': {
                    borderBottomColor: theme.palette.darkinputtext
                  },
                  '& .MuiFormHelperText-root': {
                    color: theme.palette.darkinputtext
                  }
                }}
                variant='filled'
                type='password'
                helperText={(errors.password?.message as string) || ''}
                error={!!errors.password}
              />

              <Box
                sx={{
                  width: '50%',
                  m: 'auto',
                  mt: '2em'
                }}
              >
                <Button
                  sx={{
                    width: '100%',
                    color: theme.palette.buttontext,
                    backgroundColor: theme.palette.buttons,
                    '&:hover': { backgroundColor: theme.palette.buttonHover },
                    borderRadius: '80px'
                  }}
                  type='submit'
                  variant='contained'
                  size='medium'
                >
                  Sign in
                </Button>
              </Box>

              <Typography variant='body1' sx={{ color: theme.palette.texts }}>
                Click here to
                <Typography
                  component='span'
                  onClick={() => navigate('/register')}
                  sx={{ color: theme.palette.maintext, display: 'inline', cursor: 'pointer', ml: 1 }}
                >
                  REGISTER
                </Typography>
              </Typography>
            </Box>
          </Box>
        </form>
      </Box>
    </Box>
  )
}

export default Login
