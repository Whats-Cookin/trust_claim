import { useState, useEffect } from 'react'
import AppBar from '@mui/material/AppBar'
import Box from '@mui/material/Box'
import Toolbar from '@mui/material/Toolbar'
import { useMediaQuery, useTheme, Button, Link } from '@mui/material'
import { useNavigate } from 'react-router-dom'
import SearchBar from '../searchbar'
import Logo from '../../assets/logolinkedtrust.svg'
import { IdentityButton } from '../IdentityManager'
import { hasIdentity } from '../../utils/web3Auth'
import { WEBSITE } from '../../utils/settings'

interface NavbarProps {
  isAuth: boolean
  toggleTheme: () => void
  isDarkMode: boolean
  isSidebarOpen: boolean
  setIsNavbarVisible: (isVisible: boolean) => void
}

const Navbar: React.FC<NavbarProps> = ({ isAuth, toggleTheme, isDarkMode, isSidebarOpen, setIsNavbarVisible }) => {
  const theme = useTheme()
  const navigate = useNavigate()
  const isSmallScreen = useMediaQuery(theme.breakpoints.down('md'))
  const [isVisible, setIsVisible] = useState(true)
  const [lastScrollTop, setLastScrollTop] = useState(0)

  const handleScroll = () => {
    const currentScrollTop = window.scrollY || document.documentElement.scrollTop

    if (currentScrollTop > lastScrollTop && currentScrollTop > 100 && isSmallScreen) {
      setIsVisible(false)
      setIsNavbarVisible(false)
    } else {
      setIsVisible(true)
      setIsNavbarVisible(true)
    }

    setLastScrollTop(currentScrollTop <= 0 ? 0 : currentScrollTop)
  }

  useEffect(() => {
    window.addEventListener('scroll', handleScroll)

    return () => {
      window.removeEventListener('scroll', handleScroll)
    }
  }, [lastScrollTop, isSmallScreen])
  const displayValue = isVisible ? 'block' : 'none'
  return (
    <AppBar
      position='fixed'
      sx={{
        backgroundColor: theme.palette.pageBackground,
        color: theme.palette.texts,
        backgroundImage: 'none',
        boxShadow: 'none',
        width: '100%',
        zIndex: 999,
        transform: isVisible ? 'translateY(0)' : 'translateY(-100%)',
        transition: 'transform 0.3s ease-in-out',
        flexDirection: 'row',
        display: isSmallScreen ? displayValue : 'block'
      }}
    >
      <Toolbar sx={{ display: 'flex' }}>
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'flex-start',
            alignItems: 'center',
            width: '50%',
            textWrap: 'wrap'
          }}
        >
          {/* The same logo, with the same way back, as on linkedtrust.us. */}
          <Link
            href={WEBSITE}
            aria-label='LinkedTrust'
            underline='none'
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: '6.4px',
              color: theme.palette.texts,
              fontSize: '18.4px',
              fontWeight: 800,
              whiteSpace: 'nowrap',
              '& span': { color: '#00b2e5' }
            }}
          >
            <img src={Logo} alt='' width={28} height={28} />
            Linked<span>Trust</span>
          </Link>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', marginLeft: 'auto', gap: 2 }}>
          <SearchBar />
          {isAuth ? (
            hasIdentity() ? (
              <IdentityButton />
            ) : null
          ) : (
            <Button
              onClick={() => navigate('/login')}
              sx={{
                color: theme.palette.sidecolor || theme.palette.text.secondary,
                fontSize: '14px',
                textTransform: 'none',
                minWidth: 'auto',
                padding: '4px 12px',
                '&:hover': {
                  backgroundColor: 'rgba(0, 0, 0, 0.04)'
                }
              }}
            >
              Login
            </Button>
          )}
        </Box>
      </Toolbar>
    </AppBar>
  )
}

export default Navbar
