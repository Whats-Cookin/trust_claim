import { describe, expect, it } from 'vitest'
import { blankLeft, splitDraft } from './letterDraft'

describe('a draft that came as a file', () => {
  it('puts its greeting, closing, name and title in their boxes', () => {
    const draft =
      'Dear Dr. Smith,\n\nI supervised Ada.\n\nShe is good.\n\nKind regards,\n\nGrace Hopper\nDirector, Yale'
    expect(splitDraft(draft)).toEqual({
      greeting: 'Dear Dr. Smith,',
      words: 'I supervised Ada.\n\nShe is good.',
      closing: 'Kind regards,',
      name: 'Grace Hopper',
      title: 'Director, Yale'
    })
  })
  it('keeps what stands above the greeting, and greets once', () => {
    const { greeting, words } = splitDraft('1 May 2026\n\nTo whom it may concern:\n\nI know Ada.')
    expect(greeting).toBe('')
    expect(words).toBe('1 May 2026\n\nTo whom it may concern:\n\nI know Ada.')
  })
  it('leaves plain words alone', () => {
    expect(splitDraft('I know Ada.\nShe is good.')).toEqual({ words: 'I know Ada.\nShe is good.' })
  })
  it('does not sign for a name that was left blank', () => {
    expect(splitDraft('Dear all,\n\nHi.\n\nSincerely,\n[Your name]\n[Title]')).toEqual({
      greeting: 'Dear all,',
      words: 'Hi.',
      closing: 'Sincerely,'
    })
  })
  it('finds a blank that is still there, and no brackets of the writer’s own', () => {
    expect(blankLeft('I met her [where].', 'I met her [where].')).toBe('[where]')
    expect(blankLeft('She said [sic] so.', 'I met her [where].')).toBeUndefined()
  })
})
