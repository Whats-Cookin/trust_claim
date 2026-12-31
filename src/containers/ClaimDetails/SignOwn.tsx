import { useEffect, useState } from 'react'
import { Box, Button, Typography } from '@mui/material'
import * as api from '../../api'
import { checkAuth } from '../../utils/authUtils'

/** For whoever made a claim that has no signature. Nobody else sees it, and once signed it is gone. */
const SignOwn = ({ claimId, onSigned }: { claimId: string; onSigned: () => Promise<void> }) => {
  const [account, setAccount] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')

  useEffect(() => {
    setAccount(null)
    if (!checkAuth()) return
    api.accountToSign(claimId).then(setAccount, () => undefined)
  }, [claimId])

  if (!account) return null
  const sign = async () => {
    setBusy(true)
    setProblem('')
    try {
      await api.signOwnClaim(claimId)
      await onSigned()
    } catch (err: any) {
      setProblem(err.response?.data?.error ?? 'That didn’t go through. Try again.')
      setBusy(false)
    }
  }
  return (
    <Box sx={{ mt: 3 }}>
      <Typography sx={{ fontSize: 15, mb: 1 }}>
        You made this. It has no signature yet. It will be signed with your {account} account.
      </Typography>
      <Button variant='contained' disabled={busy} onClick={sign} sx={{ textTransform: 'none' }}>
        {busy ? 'One moment' : 'Sign'}
      </Button>
      {problem && (
        <Typography role='alert' sx={{ color: 'error.main', fontSize: 15, mt: 1 }}>
          {problem}
        </Typography>
      )}
    </Box>
  )
}

export default SignOwn
