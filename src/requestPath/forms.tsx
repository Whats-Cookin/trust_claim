import { useEffect, useRef, useState } from 'react'
import type { InputHTMLAttributes } from 'react'
import { askForCode, problemOf } from './api'
import type { Addition, Problem } from './api'

const KINDS: Record<string, InputHTMLAttributes<HTMLInputElement>> = {
  url: { inputMode: 'url', autoComplete: 'url' },
  handle: { autoComplete: 'username' },
  email: { inputMode: 'email', autoComplete: 'email' },
  // The code moves from the mail to the box by itself on phones that offer it.
  code: { inputMode: 'numeric', autoComplete: 'one-time-code', maxLength: 6 }
}

interface OneBoxProps {
  label: string
  placeholder?: string
  kind: keyof typeof KINDS
  button: string
  busy: boolean
  /** Sends by itself at this many letters. */
  sendAt?: number
  onDone: (value: string) => Promise<Problem | null>
}

/** One box, one button. */
export const OneBox = ({ label, placeholder, kind, button, busy, sendAt, onDone }: OneBoxProps) => {
  const [value, setValue] = useState('')
  const [working, setWorking] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const box = useRef<HTMLInputElement>(null)
  useEffect(() => box.current?.focus(), [])

  const send = async (text: string) => {
    if (working || busy || !text.trim()) return
    setWorking(true)
    const found = await onDone(text.trim())
    setWorking(false)
    if (found) {
      setProblem(found.error)
      if (sendAt) setValue('')
      box.current?.focus()
    }
  }
  return (
    <form
      noValidate
      onSubmit={event => {
        event.preventDefault()
        send(value)
      }}
    >
      <div className='one-line'>
        <input
          ref={box}
          className='input'
          aria-label={label}
          aria-invalid={!!problem}
          autoCapitalize='none'
          autoCorrect='off'
          spellCheck={false}
          enterKeyHint='done'
          placeholder={placeholder}
          value={value}
          onChange={e => {
            setValue(e.target.value)
            setProblem(null)
            if (sendAt && e.target.value.length === sendAt) send(e.target.value)
          }}
          {...KINDS[kind]}
        />
        <button className='button' disabled={working || busy || !value.trim()}>
          {button}
        </button>
      </div>
      {problem && (
        <p className='problem' role='alert'>
          {problem}
        </p>
      )}
    </form>
  )
}

interface EmailCodeProps {
  /** What they signed: endorsement. */
  thing: string
  id: number
  signerKey: string
  busy: boolean
  add: (addition: Addition) => Promise<Problem | null>
}

/** An address, then the code that arrives there. */
export const EmailCode = ({ thing, id, signerKey, busy, add }: EmailCodeProps) => {
  const [email, setEmail] = useState('')
  if (!email) {
    return (
      <>
        <p className='before'>We send a code to it. Your {thing} then shows the part after the @, never the address.</p>
        <OneBox
          key='email'
          label='Your email'
          placeholder='you@work.com'
          kind='email'
          button='Send code'
          busy={busy}
          onDone={async typed => {
            try {
              await askForCode(id, signerKey, typed)
              setEmail(typed)
              return null
            } catch (err) {
              return problemOf(err, 'That didn’t send. Try again.')
            }
          }}
        />
      </>
    )
  }
  return (
    <>
      <p className='before'>
        Code sent to {email}.{' '}
        <button type='button' className='as-link' onClick={() => setEmail('')}>
          Change it or send again
        </button>
      </p>
      <OneBox
        key='code'
        label='The six numbers from the mail'
        placeholder='6 numbers'
        kind='code'
        button='Done'
        busy={busy}
        sendAt={6}
        onDone={code => add({ email, code })}
      />
    </>
  )
}
