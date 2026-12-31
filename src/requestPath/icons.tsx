import type { IconDefinition } from '@fortawesome/free-solid-svg-icons'
import { faAward } from '@fortawesome/free-solid-svg-icons/faAward'
import { faBookmark } from '@fortawesome/free-solid-svg-icons/faBookmark'
import { faCheck } from '@fortawesome/free-solid-svg-icons/faCheck'
import { faCode } from '@fortawesome/free-solid-svg-icons/faCode'
import { faCommentSms } from '@fortawesome/free-solid-svg-icons/faCommentSms'
import { faCommentDots } from '@fortawesome/free-solid-svg-icons/faCommentDots'
import { faCopy } from '@fortawesome/free-solid-svg-icons/faCopy'
import { faDownload } from '@fortawesome/free-solid-svg-icons/faDownload'
import { faEnvelope } from '@fortawesome/free-solid-svg-icons/faEnvelope'
import { faEye } from '@fortawesome/free-solid-svg-icons/faEye'
import { faFileLines } from '@fortawesome/free-solid-svg-icons/faFileLines'
import { faFileSignature } from '@fortawesome/free-solid-svg-icons/faFileSignature'
import { faGlobe } from '@fortawesome/free-solid-svg-icons/faGlobe'
import { faImage } from '@fortawesome/free-solid-svg-icons/faImage'
import { faLink } from '@fortawesome/free-solid-svg-icons/faLink'
import { faPaperPlane } from '@fortawesome/free-solid-svg-icons/faPaperPlane'
import { faPlus } from '@fortawesome/free-solid-svg-icons/faPlus'
import { faPrint } from '@fortawesome/free-solid-svg-icons/faPrint'
import { faSignature } from '@fortawesome/free-solid-svg-icons/faSignature'
import { faUser } from '@fortawesome/free-solid-svg-icons/faUser'
import { faVideo } from '@fortawesome/free-solid-svg-icons/faVideo'
import { faWallet } from '@fortawesome/free-solid-svg-icons/faWallet'
import { faDiagramProject } from '@fortawesome/free-solid-svg-icons/faDiagramProject'
import { faTable } from '@fortawesome/free-solid-svg-icons/faTable'
import { faBluesky } from '@fortawesome/free-brands-svg-icons/faBluesky'
import { faGoogle } from '@fortawesome/free-brands-svg-icons/faGoogle'
import { faLinkedin } from '@fortawesome/free-brands-svg-icons/faLinkedin'
import { faWhatsapp } from '@fortawesome/free-brands-svg-icons/faWhatsapp'

const ICONS: Record<string, IconDefinition> = {
  award: faAward,
  bluesky: faBluesky,
  check: faCheck,
  code: faCode,
  comment: faCommentDots,
  copy: faCopy,
  download: faDownload,
  email: faEnvelope,
  eye: faEye,
  file: faFileLines,
  data: faTable,
  globe: faGlobe,
  graph: faDiagramProject,
  wallet: faWallet,
  google: faGoogle,
  image: faImage,
  keep: faBookmark,
  letter: faFileSignature,
  link: faLink,
  linkedin: faLinkedin,
  plus: faPlus,
  print: faPrint,
  send: faPaperPlane,
  sign: faSignature,
  text: faCommentSms,
  user: faUser,
  video: faVideo,
  whatsapp: faWhatsapp
}

export const Icon = ({ name }: { name: string }) => {
  const icon = ICONS[name]
  if (!icon) return null
  const [width, height, , , path] = icon.icon
  return (
    <svg className='icon' viewBox={`0 0 ${width} ${height}`} aria-hidden='true' focusable='false'>
      <path d={path as string} fill='currentColor' />
    </svg>
  )
}
