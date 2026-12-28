import React, { useState } from 'react'
import {
  Drawer,
  List,
  ListItemText,
  ListItemButton,
  Box,
  Button,
  useTheme,
  Typography,
  useMediaQuery
} from '@mui/material'
import { DynamicFeed, DarkMode, Logout, Login } from '@mui/icons-material'
import KeyboardDoubleArrowRightIcon from '@mui/icons-material/KeyboardDoubleArrowRight'
import KeyboardDoubleArrowLeftIcon from '@mui/icons-material/KeyboardDoubleArrowLeft'
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined'
import AddCircleOutlineOutlinedIcon from '@mui/icons-material/AddCircleOutlineOutlined'
import AlternateEmailIcon from '@mui/icons-material/AlternateEmail'
import StarOutlineIcon from '@mui/icons-material/StarOutline'
import FormatQuoteIcon from '@mui/icons-material/FormatQuote'
import { useNavigate, Link, useLocation } from 'react-router-dom'
import BottomNav from './BottomNav'
import { clearAuth } from '../../utils/authUtils'
import EndorseUsDialog from '../../containers/PlatformFeedback/EndorseUsDialog'

interface SidebarProps {
  isAuth: boolean
  isOpen: boolean
  toggleSidebar: () => void
  toggleTheme: () => void
  isDarkMode: boolean
  isNavbarVisible: boolean
}

const Sidebar: React.FC<SidebarProps> = ({
  isAuth,
  isOpen,
  toggleSidebar,
  toggleTheme,
  isDarkMode,
  isNavbarVisible
}) => {
  const [endorseUsOpen, setEndorseUsOpen] = useState(false)
  const navigate = useNavigate()
  const theme = useTheme()
  const location = useLocation()
  const isMobile = useMediaQuery(theme.breakpoints.down('md'))

  const handleLogout = () => {
    clearAuth()
    navigate('/login')
  }

  const iconStyle = { color: theme.palette.sidecolor, width: '1.5rem', height: '1.5rem' }

  const getActiveStyle = (path: string) => ({
    backgroundColor: location.pathname === path ? theme.palette.pageBackground : 'transparent',
    transition: 'background-color 0.3s, box-shadow 0.3s',
    minHeight: '65px'
  })

  const isAuthPage = location.pathname === '/login' || location.pathname === '/register'

  if (isMobile) {
    return (
      <>
        <BottomNav
          isAuth={isAuth}
          toggleTheme={toggleTheme}
          isDarkMode={isDarkMode}
          onOpenEndorseUs={() => setEndorseUsOpen(true)}
        />
        <EndorseUsDialog open={endorseUsOpen} onClose={() => setEndorseUsOpen(false)} />
      </>
    )
  }

  return (
    <Drawer
      variant='permanent'
      sx={{
        width: isOpen ? 200 : 40,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: isOpen ? 200 : 40,
          position: 'relative',
          boxSizing: 'border-box',
          backgroundColor: theme.palette.menuBackground,
          color: theme.palette.sidecolor,
          transition: 'width 0.3s, opacity 0.3s, margin-top 0.3s',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          overflow: 'hidden',
          borderRight: 'none',
          borderRadius: '0 20px 40px 0',
          marginTop: isNavbarVisible && !isAuthPage ? '64px' : '0',
          height: isNavbarVisible && !isAuthPage ? 'calc(100vh - 64px)' : '100vh',
          overflowX: 'hidden',
          // Collapsed the rail is 40px, but a list item's default padding plus
          // a 24px icon needs 56px, so the icons spill over the edge.
          '& .MuiListItemButton-root': {
            paddingLeft: isOpen ? '16px' : '8px',
            paddingRight: isOpen ? '16px' : '8px',
            gap: isOpen ? '20px' : 0,
            justifyContent: isOpen ? 'flex-start' : 'center'
          }
        }
      }}
    >
      <List sx={{ paddingTop: '0px' }}>
        <ListItemButton sx={{ gap: '20px', transition: 'all 0.3s', minHeight: '65px' }} onClick={toggleSidebar}>
          {isOpen ? <KeyboardDoubleArrowLeftIcon sx={iconStyle} /> : <KeyboardDoubleArrowRightIcon sx={iconStyle} />}
          <ListItemText
            primary='Close'
            sx={{ display: isOpen ? 'block' : 'none' }}
            primaryTypographyProps={{ variant: 'body2' }}
          />
        </ListItemButton>

        <ListItemButton sx={{ gap: '20px', ...getActiveStyle('/feed') }} onClick={() => navigate('/feed')}>
          <DynamicFeed sx={iconStyle} />
          <ListItemText
            primary='Feed'
            sx={{ display: isOpen ? 'block' : 'none', transition: 'all 0.3s' }}
            primaryTypographyProps={{ variant: 'body2' }}
          />
        </ListItemButton>

        {isAuth && (
          <ListItemButton sx={{ gap: '20px', ...getActiveStyle('/claim') }} onClick={() => navigate('/claim')}>
            <AddCircleOutlineOutlinedIcon sx={iconStyle} />
            <ListItemText
              primary='Claim'
              sx={{ display: isOpen ? 'block' : 'none', transition: 'all 0.3s' }}
              primaryTypographyProps={{ variant: 'body2' }}
            />
          </ListItemButton>
        )}

        {isAuth && (
          <ListItemButton sx={{ gap: '20px', ...getActiveStyle('/mine') }} onClick={() => navigate('/mine')}>
            <FormatQuoteIcon sx={iconStyle} />
            <ListItemText
              primary='Mine'
              sx={{ display: isOpen ? 'block' : 'none', transition: 'all 0.3s' }}
              primaryTypographyProps={{ variant: 'body2' }}
            />
          </ListItemButton>
        )}

        {isAuth && (
          <ListItemButton
            sx={{ gap: '20px', ...getActiveStyle('/request-testimonial') }}
            onClick={() => navigate('/request-testimonial')}
          >
            <StarOutlineIcon sx={iconStyle} />
            <ListItemText
              primary='Request a Rating'
              sx={{ display: isOpen ? 'block' : 'none', transition: 'all 0.3s' }}
              primaryTypographyProps={{ variant: 'body2' }}
            />
          </ListItemButton>
        )}

        <ListItemButton sx={{ gap: '20px', transition: 'all 0.3s', minHeight: '65px' }} onClick={toggleTheme}>
          {isDarkMode ? <LightModeOutlinedIcon sx={iconStyle} /> : <DarkMode sx={iconStyle} />}
          <ListItemText
            primary={isDarkMode ? 'Light' : 'Dark'}
            sx={{ display: isOpen ? 'block' : 'none' }}
            primaryTypographyProps={{ variant: 'body2' }}
          />
        </ListItemButton>

        <ListItemButton sx={{ gap: '20px', ...getActiveStyle('/at') }} onClick={() => navigate('/at')}>
          <AlternateEmailIcon sx={iconStyle} />
          <ListItemText
            primary='ATProto'
            sx={{ display: isOpen ? 'block' : 'none', transition: 'all 0.3s' }}
            primaryTypographyProps={{ variant: 'body2' }}
          />
        </ListItemButton>

        {isAuth ? (
          <ListItemButton sx={{ gap: '20px', transition: 'all 0.3s', minHeight: '65px' }} onClick={handleLogout}>
            <Logout sx={iconStyle} />
            <ListItemText
              primary='Log out'
              sx={{ display: isOpen ? 'block' : 'none' }}
              primaryTypographyProps={{ variant: 'body2' }}
            />
          </ListItemButton>
        ) : (
          <ListItemButton sx={{ gap: '20px', ...getActiveStyle('/login') }} onClick={() => navigate('/login')}>
            <Login sx={iconStyle} />
            <ListItemText
              primary='Login'
              sx={{ display: isOpen ? 'block' : 'none', transition: 'all 0.3s' }}
              primaryTypographyProps={{ variant: 'body2' }}
            />
          </ListItemButton>
        )}
      </List>
      <Footer isOpen={isOpen} onOpenEndorseUs={() => setEndorseUsOpen(true)} />
      <EndorseUsDialog open={endorseUsOpen} onClose={() => setEndorseUsOpen(false)} />
    </Drawer>
  )
}

const Footer: React.FC<{ isOpen: boolean; onOpenEndorseUs: () => void }> = ({ isOpen, onOpenEndorseUs }) => {
  const theme = useTheme()

  return (
    <Box sx={{ display: isOpen ? 'flex' : 'none', flexDirection: 'column', padding: '0.5rem', width: '100%', gap: 1 }}>
      <Button
        variant='contained'
        color='primary'
        fullWidth
        onClick={onOpenEndorseUs}
        sx={{
          textTransform: 'none',
          fontWeight: 700,
          py: 1,
          borderRadius: 2,
          boxShadow: theme.shadows[2]
        }}
      >
        Endorse Us
      </Button>
      <Box
        sx={{
          display: 'flex',
          gap: '10px',
          textAlign: 'left',
          justifyContent: 'flex-start',
          flexDirection: 'row',
          alignItems: 'center',
          flexWrap: 'wrap'
        }}
      >
        <Link to='/terms' style={{ color: theme.palette.texts, textDecoration: 'none' }}>
          <Typography variant='body2'>Terms of Service</Typography>
        </Link>
        <Link to='/privacy' style={{ color: theme.palette.texts, textDecoration: 'none' }}>
          <Typography variant='body2'>Privacy Policy</Typography>
        </Link>
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'flex-start' }}>
        <Link to='https://linkedtrust.us/' style={{ color: theme.palette.texts, textDecoration: 'none' }}>
          <Typography variant='body2'>© {new Date().getFullYear()} LinkedTrust</Typography>
        </Link>
      </Box>
    </Box>
  )
}

export default Sidebar
