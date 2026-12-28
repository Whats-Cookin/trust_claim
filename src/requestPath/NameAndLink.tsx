// Who is asking: a name and one link. The same boxes for a new request and for putting one right.
import { useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Problem } from './AnswerBoxes'
import { goToProblem, problemsOf, without } from './api'
import type { Problems } from './api'
import type { View } from './types'

interface NameAndLinkProps {
  view: View
  start?: { name: string; link: string }
  button: string
  className?: string
  onSend: (name: string, link: string) => Promise<void>
  children?: ReactNode
  /** More of the form, above its button. */
  extra?: ReactNode
}

const NameAndLink = ({ view, start, button, className = 'form', onSend, children, extra }: NameAndLinkProps) => {
  const { words } = view
  const [busy, setBusy] = useState(false)
  const [problems, setProblems] = useState<Problems>({})
  const form = useRef<HTMLFormElement>(null)

  const stopAt = (found: Problems) => {
    setProblems(found)
    setBusy(false)
    goToProblem(form.current, found)
  }
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (busy || !form.current) return
    const data = new FormData(form.current)
    const name = String(data.get('name') ?? '').trim()
    const link = String(data.get('link') ?? '').trim()
    if (!name || !link)
      return stopAt({ ...(!name && { name: 'Enter a name' }), ...(!link && { link: words.linkWrong }) })
    setBusy(true)
    setProblems({})
    try {
      await onSend(name, link)
    } catch (err) {
      stopAt(problemsOf(err, 'That didn’t go through. Try again.'))
    }
  }

  const box = (field: 'name' | 'link', label: string, extra: object) => (
    <label>
      {label}
      <input
        className='input'
        name={field}
        defaultValue={start?.[field]}
        aria-invalid={field in problems}
        onInput={() => setProblems(have => without(have, field))}
        {...extra}
      />
      <Problem>{problems[field]}</Problem>
    </label>
  )
  return (
    <form className={className} ref={form} onSubmit={submit} noValidate>
      {box('name', words.name, {
        autoComplete: view.about === 'ORGANIZATION' ? 'organization' : 'name',
        autoCapitalize: 'words',
        enterKeyHint: 'next'
      })}
      {box('link', words.link, {
        autoComplete: 'url',
        inputMode: 'url',
        autoCapitalize: 'none',
        autoCorrect: 'off',
        spellCheck: false,
        enterKeyHint: 'go',
        placeholder: words.linkHint
      })}
      {extra}
      <Problem>{problems['']}</Problem>
      <button className='button' disabled={busy}>
        {busy ? 'One moment' : button}
      </button>
      {children}
    </form>
  )
}

export default NameAndLink
