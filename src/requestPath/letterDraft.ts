// A draft that came as a file has its own greeting and closing. They go into the boxes for them,
// so that the letter doesn't greet twice. Every other word stays where it was.

export interface DraftLetter {
  greeting?: string
  words: string
  closing?: string
  name?: string
  title?: string
}

const isShort = (line: string, max: number) => !!line && line.length <= max
const isGreeting = (line: string) =>
  isShort(line, 90) && /[,:،]$/.test(line) && !/[.!?]\s/.test(line.replace(/\b\w{1,4}\.\s/g, ''))
const isClosing = (line: string) => isShort(line, 40) && /[,،]$/.test(line)
const isBlank = (line: string) => /\[.*\]|_{3,}/.test(line)

export const splitDraft = (text: string): DraftLetter => {
  const lines = text.split('\n').map(line => line.trim())
  const filled = lines.filter(Boolean)
  const first = lines.findIndex(Boolean)
  // A date or an address above the greeting stays above it, with the words.
  const greets = isGreeting(filled[0] ?? '')
  const greetsLater = !greets && filled.slice(1, 9).some(line => /^(dear|to whom)\b/i.test(line) && isGreeting(line))
  let end = lines.length
  let last: Pick<DraftLetter, 'closing' | 'name' | 'title'> = {}
  for (let i = lines.length - 1, seen = 0; i > first && seen < 6; i--) {
    if (!lines[i]) continue
    seen++
    if (!isClosing(lines[i])) continue
    const [name, ...title] = lines.slice(i + 1).filter(Boolean)
    if (name && !isShort(name, 80)) break
    last = {
      closing: lines[i],
      ...(name && !isBlank(name) && { name }),
      ...(title.length > 0 && !title.some(isBlank) && { title: title.join('\n') })
    }
    end = i
    break
  }
  return {
    ...(greets ? { greeting: filled[0] } : greetsLater && { greeting: '' }),
    words: lines
      .slice(greets ? first + 1 : 0, end)
      .join('\n')
      .trim(),
    ...last
  }
}

/** A blank the draft left for its writer, like [how you know her], that is still there. */
export const blankLeft = (words: string, draft: string): string | undefined =>
  (words.match(/\[[^\][\n]{1,80}\]/g) ?? []).find(blank => draft.includes(blank))
