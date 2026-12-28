// A letter whose author has not signed it here: who says that they did sign it, how they know, and
// what public pages say about the author. The author can still sign it, and then it is theirs.
import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { checkAuth, getIdentityHints } from '../utils/authUtils'
import { goToProblem, problemsOf, putUpUnsigned, takeDown, vouchFor, without } from './api'
import type { Problems } from './api'
import { Problem } from './AnswerBoxes'
import GoogleButton from './GoogleButton'
import { Icon } from './icons'
import { forgetSigned, keepSigned, makeKey, vouchedWith } from './keys'
import type { Piece, View } from './types'

const host = (page: string) => new URL(page).hostname.replace(/^www\./, '')

export const AsPer = ({ piece, example }: { piece: Piece; example?: boolean }) => (
  <>
    {piece.unsigned && <p className='as-per'>{piece.name} has not signed it on this site.</p>}
    {piece.vouches.map(({ id, name, words, when, signedInWith }) => (
      <p key={id} className='as-per'>
        <b>As per {name}</b> “{words}”
        <span>
          {signedInWith && `Signed in with ${signedInWith.with}, `}
          {when}
        </span>
      </p>
    ))}
    {!example && piece.facts.length > 0 && (
      <section className='facts'>
        <h2 className='heading small'>{piece.name}</h2>
        <ul>
          {piece.facts.map(({ words, page, record }) => (
            <li key={record}>
              {words}{' '}
              <a href={page} target='_blank' rel='noopener noreferrer'>
                {host(page)}
              </a>
            </li>
          ))}
        </ul>
        <p className='hint'>Read on these pages by LinkedTrust, {piece.facts[0].read}</p>
      </section>
    )}
  </>
)

type Field = { name: string; label: string; extra?: object; long?: boolean }
interface SmallFormProps {
  fields: Field[]
  start?: Record<string, string>
  /** What an empty box says. Boxes that are not here can stay empty. */
  needed: Record<string, string>
  button: string
  onSend: (said: Record<string, string>) => Promise<void>
  onCancel: () => void
  children?: ReactNode
}
const SmallForm = ({ fields, start = {}, needed, button, onSend, onCancel, children }: SmallFormProps) => {
  const [busy, setBusy] = useState(false)
  const [problems, setProblems] = useState<Problems>({})
  const form = useRef<HTMLFormElement>(null)
  useEffect(() => {
    form.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [])
  const stopAt = (found: Problems) => {
    setProblems(found)
    setBusy(false)
    goToProblem(form.current, found)
  }
  const send = async (event: FormEvent) => {
    event.preventDefault()
    if (busy || !form.current) return
    const data = new FormData(form.current)
    const said = Object.fromEntries(fields.map(({ name }) => [name, String(data.get(name) ?? '').trim()]))
    const missing = Object.fromEntries(Object.entries(needed).filter(([name]) => !said[name]))
    if (Object.keys(missing).length) return stopAt(missing)
    setBusy(true)
    setProblems({})
    try {
      await onSend(said)
    } catch (err) {
      stopAt(problemsOf(err, 'That didn’t go through. Try again.'))
    }
  }
  return (
    <form ref={form} className='box form small-form' noValidate onSubmit={send}>
      {children}
      {fields.map(({ name, label, extra, long }) => {
        const Box = long ? 'textarea' : 'input'
        return (
          <label key={name}>
            {label}
            <Box
              className='input'
              name={name}
              defaultValue={start[name]}
              aria-invalid={name in problems}
              onInput={() => setProblems(have => without(have, name))}
              {...(long && { rows: 3 })}
              {...extra}
            />
            <Problem>{problems[name]}</Problem>
          </label>
        )
      })}
      <Problem>{problems['']}</Problem>
      <button className='button' disabled={busy}>
        {busy ? 'One moment' : button}
      </button>
      <button type='button' className='as-link' onClick={onCancel}>
        Cancel
      </button>
    </form>
  )
}

/** For somebody who knows that the author signed the letter. */
export const Vouch = ({ piece, onChanged }: { piece: Piece; onChanged: () => Promise<void> }) => {
  const [open, setOpen] = useState(false)
  const [signedIn, setSignedIn] = useState(checkAuth)
  const [problem, setProblem] = useState<string>()
  const [key] = useState(makeKey)
  const own = piece.vouches.map(v => vouchedWith(v.id)).find(Boolean)
  if (own) {
    return (
      <p className='your-own'>
        <button
          type='button'
          className='as-link'
          onClick={() =>
            takeDown(own.id, own.key)
              .then(() => forgetSigned(own.id))
              .then(onChanged)
          }
        >
          Take back what you said
        </button>
      </p>
    )
  }
  if (!open) {
    return (
      <button type='button' className='button plain wide' onClick={() => setOpen(true)}>
        <Icon name='check' />
        Say that {piece.name} signed it
      </button>
    )
  }
  return (
    <SmallForm
      key={String(signedIn)}
      fields={[
        { name: 'words', label: `How you know ${piece.name} signed it`, long: true, extra: { maxLength: 600 } },
        { name: 'name', label: 'Your name', extra: { autoComplete: 'name', autoCapitalize: 'words' } }
      ]}
      start={{ name: signedIn ? getIdentityHints().name : '' }}
      needed={{ words: 'Write how you know', name: 'Write your name' }}
      button='Add it, with your name'
      onCancel={() => setOpen(false)}
      onSend={async ({ words, name }) => {
        const id = await vouchFor(piece.id, key, words, name)
        keepSigned({ id, key, name })
        setOpen(false)
        await onChanged()
      }}
    >
      {!signedIn && (
        <>
          <GoogleButton
            onSignedIn={() => setSignedIn(true)}
            onProblem={() => setProblem('Google sign-in didn’t go through. Try again.')}
          />
          <Problem>{problem}</Problem>
        </>
      )}
    </SmallForm>
  )
}

/** For the person who asked: the PDF there is signed by hand, and gets its page before its author signs here. */
export const PutUp = ({ view, token, accessKey }: { view: View; token: string; accessKey: string }) => {
  const [open, setOpen] = useState(false)
  if (!open) {
    return (
      <button type='button' className='as-link put-up' onClick={() => setOpen(true)}>
        It’s already signed
      </button>
    )
  }
  return (
    <SmallForm
      fields={[
        { name: 'by', label: 'Who signed it', extra: { autoCapitalize: 'words' } },
        {
          name: 'link',
          label: 'A link to them (optional)',
          extra: { inputMode: 'url', autoCapitalize: 'none', placeholder: view.words.linkHint }
        },
        {
          name: 'date',
          label: 'Date on the letter (optional)',
          extra: { type: 'date', max: new Date().toISOString().slice(0, 10) }
        }
      ]}
      needed={{ by: 'Write who signed it' }}
      button='Make its page'
      onCancel={() => setOpen(false)}
      onSend={async ({ by, link, date }) => {
        const id = await putUpUnsigned(token, accessKey, { by, link, date })
        window.location.assign(`/${view.route}/${id}`)
      }}
    />
  )
}
