// Ways for a link to leave this phone or computer in the person's own hands.
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Icon } from './icons'

/** Held in the hand: its share sheet and its text app are the way out. A desk has mail and the clipboard. */
export const onPhone = () => window.matchMedia('(pointer: coarse)').matches
export const hasShareSheet = () => onPhone() && typeof navigator.share === 'function'

/** True when it was handed to an app; false when the sheet was closed. */
export const share = async (data: ShareData): Promise<boolean> => {
  try {
    await navigator.share(data)
    return true
  } catch {
    return false
  }
}

const copyText = async (text: string): Promise<void> => {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    // Older in-app browsers have no clipboard of their own.
    const box = document.createElement('textarea')
    box.value = text
    box.style.position = 'fixed'
    box.style.opacity = '0'
    document.body.appendChild(box)
    box.select()
    document.execCommand('copy')
    box.remove()
  }
}

export const CopyButton = ({
  text,
  className = 'button plain',
  icon = 'copy',
  onCopied,
  children
}: {
  text: string
  className?: string
  icon?: string
  onCopied?: () => void
  children: ReactNode
}) => {
  const [copied, setCopied] = useState(false)
  const timer = useRef<number>()
  useEffect(() => () => window.clearTimeout(timer.current), [])
  return (
    <button
      type='button'
      className={className}
      onClick={async () => {
        await copyText(text)
        setCopied(true)
        onCopied?.()
        window.clearTimeout(timer.current)
        timer.current = window.setTimeout(() => setCopied(false), 2500)
      }}
    >
      <Icon name={copied ? 'check' : icon} />
      {/* Both in one place, so nothing around the button moves. */}
      <span className='label'>
        <span className={copied ? 'gone' : undefined}>{children}</span>
        <span aria-live='polite'>{copied && 'Copied'}</span>
      </span>
    </button>
  )
}

/** A post on their own LinkedIn: the page's title and picture come with the link. */
export const LinkedIn = ({ address, className }: { address: string; className?: string }) => (
  <a
    className={className}
    href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(address)}`}
    target='_blank'
    rel='noopener noreferrer'
  >
    <Icon name='linkedin' />
    LinkedIn
  </a>
)

/** Their own text, WhatsApp and mail apps, opened with the message in them. */
export const OwnApps = ({ message, subject, onUsed }: { message: string; subject: string; onUsed?: () => void }) => {
  const body = encodeURIComponent(message)
  return (
    <>
      {onPhone() && (
        <a className='button plain' href={`sms:?&body=${body}`} onClick={onUsed}>
          <Icon name='text' />
          Text
        </a>
      )}
      <a
        className='button plain'
        href={`https://wa.me/?text=${body}`}
        target='_blank'
        rel='noopener noreferrer'
        onClick={onUsed}
      >
        <Icon name='whatsapp' />
        WhatsApp
      </a>
      <a className='button plain' href={`mailto:?subject=${encodeURIComponent(subject)}&body=${body}`} onClick={onUsed}>
        <Icon name='email' />
        Email
      </a>
    </>
  )
}
