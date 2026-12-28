import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { createRequest, Problem, problemOf } from './api'
import { Icon } from './icons'
import { askedOn } from './keys'
import { PieceView } from './PieceView'
import type { Piece, View } from './types'

const Ask = ({ view, example }: { view: View; example: Piece | null }) => {
  const { words } = view
  // Someone who already has a link comes back to it and to their answers.
  const [asked] = useState(() =>
    new URLSearchParams(window.location.search).has('new') ? undefined : askedOn(view.route)
  )
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<Problem | null>(null)
  const form = useRef<HTMLFormElement>(null)

  useEffect(() => {
    if (asked) window.location.replace(`/${view.route}/${asked.token}`)
  }, [asked, view.route])
  if (asked) return null

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (busy || !form.current) return
    const data = new FormData(form.current)
    const name = String(data.get('name') ?? '').trim()
    const link = String(data.get('link') ?? '').trim()
    const empty = !name ? 'name' : !link ? 'link' : null
    if (empty) {
      form.current.querySelector<HTMLInputElement>(`[name=${empty}]`)?.focus()
      return setProblem({
        field: empty,
        error: empty === 'name' ? 'Enter a name' : words.linkWrong
      })
    }
    setBusy(true)
    setProblem(null)
    try {
      const { token, key } = await createRequest(view.route, name, link)
      window.location.replace(`/${view.route}/${token}#${key}`)
    } catch (err) {
      const found = problemOf(err, 'That didn’t go through. Try again.')
      setProblem(found)
      setBusy(false)
      if (found.field) form.current?.querySelector<HTMLInputElement>(`[name=${found.field}]`)?.focus()
    }
  }

  const box = (field: 'name' | 'link', label: string, extra: object) => (
    <label>
      {label}
      <input
        className='input'
        name={field}
        aria-invalid={problem?.field === field}
        aria-describedby={problem?.field === field ? 'problem' : undefined}
        onInput={() => problem && setProblem(null)}
        {...extra}
      />
      {problem?.field === field && (
        <span className='problem' id='problem'>
          {problem.error}
        </span>
      )}
    </label>
  )

  return (
    <main className={example ? 'start' : 'start alone'}>
      <div className='ask'>
        <h1>
          {words.title} <span className='fade-word'>{words.titleWord}</span>
        </h1>
        <p className='sub'>{words.line}</p>
        <ol className='steps'>
          {words.steps.map(step => (
            <li key={step.text}>
              <span className='tile'>
                <Icon name={step.icon} />
              </span>
              {step.text}
            </li>
          ))}
        </ol>
        <form className='form' ref={form} onSubmit={submit} noValidate>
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
          {problem && !problem.field && (
            <p className='problem' role='alert'>
              {problem.error}
            </p>
          )}
          <button className='button' disabled={busy}>
            {busy ? 'One moment' : 'Get my link'}
          </button>
        </form>
      </div>
      {example && (
        <div className='example'>
          <PieceView piece={example} example />
        </div>
      )}
    </main>
  )
}

export default Ask
