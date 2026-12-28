import { Box, Link, Typography } from '@mui/material'

/** What everyone gets of a private claim: that it is there, and the public nodes it connects. */
export interface PrivateRecord {
  connects: { id: number; name: string; nodeUri: string }[]
}

const PrivateClaim = ({ connects }: PrivateRecord) => (
  <Box
    sx={{
      bgcolor: '#E5E7EB',
      color: '#4B5563',
      border: '1px dashed #9CA3AF',
      borderRadius: '14px',
      px: { xs: 2, sm: 3 },
      py: 4,
      textAlign: 'center'
    }}
  >
    <Typography sx={{ fontSize: 18, fontWeight: 600 }}>Private</Typography>
    {connects.map(node => (
      <Link
        key={node.id}
        href={node.nodeUri}
        target='_blank'
        rel='noopener noreferrer'
        sx={{ display: 'block', mt: 1, fontSize: 14.5, color: 'inherit', wordBreak: 'break-word' }}
      >
        {node.name}
      </Link>
    ))}
  </Box>
)

export default PrivateClaim
