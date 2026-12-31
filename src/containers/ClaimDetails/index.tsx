import React, { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Box, Button, CircularProgress, Link, Typography, useTheme } from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import * as api from '../../api'
import { BACKEND_BASE_URL } from '../../utils/settings'
import { signerKey } from '../../requestPath/keys'
import { isPrivateNode } from '../../utils/privateNode'
import PrivateClaim, { PrivateRecord } from './PrivateClaim'
import SignOwn from './SignOwn'

declare global {
  namespace JSX {
    interface IntrinsicElements {
      'linked-badge': React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & {
        'claim-id': number | string
        layout?: string
        theme?: string
        'api-base'?: string
      }
    }
  }
}

interface IHomeProps {
  isDarkMode: boolean
}

const serif = "'Literata', Georgia, serif"

const label = (k: string) =>
  k
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/^./, c => c.toUpperCase())
    .replace(/Uri$/i, 'URI')
    .replace(/Id$/i, 'ID')

const isUrl = (v: unknown) => typeof v === 'string' && /^https?:\/\//.test(v)

// Anything already shown by the badge itself, plus internals nobody reads.
const HIDDEN = new Set([
  'id',
  'claim_id',
  'statement',
  'stars',
  'score',
  'image',
  'images',
  'edges',
  'digestMultibase',
  'lastProcessedAt',
  'processedAt',
  'createdAt',
  'updatedAt',
  'exposure'
])

const VIA: Record<string, string> = {
  'google-oauth': 'Signed in with Google',
  'bluesky-oauth': 'Signed in with Bluesky',
  'github-oauth': 'Signed in with GitHub',
  'linkedin-oauth': 'Signed in with LinkedIn',
  'ethereum-signature': 'Signed in with a wallet',
  password: 'Signed in with an email and password',
  none: 'No sign-in, only the name typed'
}
/** The signature, field by field. */
const signature = (proof: string): [string, unknown][] => {
  try {
    const { witness, authenticationMethod: via, verificationMethod, created, proofValue } = JSON.parse(proof)
    return [
      ['signer', VIA[witness?.via ?? via] ?? witness?.via ?? via],
      ['signingKey', verificationMethod],
      ['signedAt', created],
      ['signature', proofValue]
    ].filter(([, v]) => v) as [string, unknown][]
  } catch {
    return [['signature', proof]]
  }
}

// The badge shows these for a public claim. It can't read a private one, so its signer reads them here.
const IN_BADGE = ['statement', 'stars']
// Their name in their own hand is not in the list of files, and has no number.
const DRAWN_NAME = 0

const ClaimDetails: React.FC<IHomeProps> = ({ isDarkMode }) => {
  const { claimId } = useParams<{ claimId: string }>()
  const navigate = useNavigate()
  const theme = useTheme()

  const [claim, setClaim] = useState<Record<string, any> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [withheld, setWithheld] = useState<PrivateRecord | null>(null)
  const [files, setFiles] = useState<{ id: number; url: string; type: string }[]>([])

  // The badge web component carries the visual style; reuse it rather than
  // rebuilding the card here.
  useEffect(() => {
    if (document.querySelector('script[data-badge-script]')) return
    const script = document.createElement('script')
    script.src = '/badge.js'
    script.defer = true
    script.setAttribute('data-badge-script', 'true')
    document.head.appendChild(script)
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    setWithheld(null)
    try {
      const res = await api.getClaim(claimId!).catch(err => {
        // Private, and this device may have the key it was signed with.
        const key = err.response?.status === 403 ? signerKey(Number(claimId)) : undefined
        // A sign-in that has run out is dropped on the way, and then this is read as anyone reads it.
        if (!err.response) return api.getClaim(claimId!)
        return key ? api.getOwnClaim(claimId!, key) : Promise.reject(err)
      })
      // A letter's PDF, and the hash it is signed with.
      const { claim: saved, document: letter, images, drawnName } = res.data as any
      setFiles([...(images ?? []), ...(drawnName ? [{ id: DRAWN_NAME, url: drawnName.url, type: 'image' }] : [])])
      setClaim({ ...saved, ...(letter && { letter: letter.url, letterHash: letter.digestMultibase }) })
    } catch (err: any) {
      if (err.response?.data?.claim?.exposure) {
        setWithheld({ connects: err.response.data.connects })
        return
      }
      console.error('Error fetching claim:', err)
      setError('Could not load this claim.')
    } finally {
      setLoading(false)
    }
  }, [claimId])

  useEffect(() => {
    if (claimId) load()
  }, [claimId, load])

  // Private, and theirs
  const own = !!claim?.exposure
  const rows = Object.entries(claim || {})
    .filter(([k, v]) => (!HIDDEN.has(k) || (own && IN_BADGE.includes(k))) && v !== null && v !== undefined && v !== '')
    .flatMap(([k, v]) => (k === 'proof' ? signature(v) : [[k, v]]) as [string, unknown][])
    .map(([k, v]) => [k, typeof v === 'object' ? JSON.stringify(v) : String(v)] as [string, string])

  const line = theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.12)' : '#E6E9EE'
  const muted = theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.6)' : '#6B7684'

  return (
    <Box
      sx={{
        width: '100%',
        
        bgcolor: theme.palette.pageBackground,
        px: { xs: 2, sm: 3 },
        py: { xs: 3, sm: 5 }
      }}
    >
      <Box sx={{ maxWidth: 760, mx: 'auto' }}>
        <Button
          onClick={() => navigate(-1)}
          startIcon={<ArrowBackIcon />}
          sx={{ textTransform: 'none', color: muted, mb: 2, pl: 0 }}
        >
          Back
        </Button>

        {loading && <CircularProgress size={26} sx={{ display: 'block', mx: 'auto', my: 6 }} />}

        {error && !loading && (
          <Typography sx={{ color: 'error.main', fontSize: 16 }}>{error}</Typography>
        )}

        {!loading && withheld && (
          <>
            <PrivateClaim {...withheld} />
            <Link href={`/explore/${claimId}`} sx={{ display: 'inline-block', fontSize: 14.5, mt: 3 }}>
              Explore the graph
            </Link>
          </>
        )}

        {!loading && !error && !withheld && claimId && (
          <>
            {own ? (
              <>
                <Typography sx={{ color: muted, fontSize: 18, fontWeight: 600 }}>Private</Typography>
                {files.map(file => (
                  <Box
                    key={file.id}
                    component={file.type === 'video' ? 'video' : 'img'}
                    src={`${file.url.startsWith('/') ? BACKEND_BASE_URL : ''}${file.url}`}
                    {...(file.type === 'video' ? { controls: true, playsInline: true } : { alt: '' })}
                    sx={{ display: 'block', maxWidth: '100%', maxHeight: file.id === DRAWN_NAME ? 96 : 480, mt: 2, bgcolor: '#fff' }}
                  />
                ))}
              </>
            ) : (
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'center',
                  // The component caps a card at 480px; widen it here so the
                  // detail page reads as a larger version of the same thing.
                  '& linked-badge': { width: '100%' },
                  '& linked-badge::part(badge)': { maxWidth: 'none' }
                }}
              >
                <linked-badge
                  claim-id={claimId}
                  theme={isDarkMode ? 'dark' : 'light'}
                  api-base={BACKEND_BASE_URL}
                />
              </Box>
            )}

            {rows.length > 0 && (
              <Box
                sx={{
                  mt: 4,
                  bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.03)' : '#fff',
                  border: `1px solid ${line}`,
                  borderRadius: '14px',
                  overflow: 'hidden'
                }}
              >
                {rows.map(([k, v], i) => (
                  <Box
                    key={k}
                    sx={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: 1,
                      px: { xs: 2, sm: 3 },
                      py: 1.75,
                      borderTop: i === 0 ? 'none' : `1px solid ${line}`
                    }}
                  >
                    <Typography sx={{ fontSize: 13.5, color: muted, minWidth: 150, flexShrink: 0 }}>
                      {label(k)}
                    </Typography>
                    {isUrl(v) ? (
                      <Link
                        href={v}
                        target='_blank'
                        rel='noopener noreferrer'
                        sx={{ fontSize: 14.5, wordBreak: 'break-all', ...(isPrivateNode(v) && { color: muted }) }}
                      >
                        {isPrivateNode(v) ? 'Private' : v.replace(/^https?:\/\/(www\.)?/, '')}
                      </Link>
                    ) : (
                      <Typography sx={{ fontFamily: serif, fontSize: 14.5, wordBreak: 'break-word' }}>
                        {v}
                      </Typography>
                    )}
                  </Box>
                ))}
              </Box>
            )}

            {claim && !claim.proof && <SignOwn claimId={claimId!} onSigned={load} />}

            <Box sx={{ display: 'flex', gap: 3, mt: 3, flexWrap: 'wrap' }}>
              <Link href={`/explore/${claimId}`} sx={{ fontSize: 14.5 }}>
                Explore the graph
              </Link>
              {!own && (
                <>
                  <Link href={`/report/${claimId}`} sx={{ fontSize: 14.5 }}>
                    Full report
                  </Link>
                  <Link href={`/badge/${claimId}`} sx={{ fontSize: 14.5 }}>
                    Embed this
                  </Link>
                  <Link href={`${BACKEND_BASE_URL}/api/claims/${claimId}`} target='_blank' sx={{ fontSize: 14.5 }}>
                    {claim?.proof ? 'JSON with signature' : 'JSON'}
                  </Link>
                </>
              )}
            </Box>
          </>
        )}
      </Box>
    </Box>
  )
}

export default ClaimDetails
