// Nobody needs an account here, so this device keeps the keys: the asker's, which opens their
// answers, and the signer's, which lets them add to what they signed. A key also travels in the
// #fragment of its own page's address, which browsers never send to a server.

import type { Said } from './api'

export interface Asked {
  view: string
  token: string
  key: string
  name: string
  link: string
}
export interface Signed {
  id: number
  token?: string
  key: string
  /** As they typed it. */
  name?: string
  /** They have sent it on to the person who asked. */
  sent?: boolean
}
export interface Draft extends Partial<Said> {
  videoUrl?: string
  key?: string
}

const read = <T>(name: string, none: T): T => {
  try {
    return JSON.parse(localStorage.getItem(name) || '') ?? none
  } catch {
    return none
  }
}
/** False when this browser keeps nothing (private mode, some in-app browsers). */
const write = (name: string, value: unknown): boolean => {
  try {
    localStorage.setItem(name, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

/** In the address of a link's own page the first time it opens. */
export const JUST_MADE = 'new'

const ASKED = 'lt_asked'
const SIGNED = 'lt_signed'
const LETTERHEAD = 'lt_letterhead'

export const askedOn = (view: string): Asked | undefined => read<Asked[]>(ASKED, []).find(a => a.view === view)
/** The request this device made for the person at this link. */
export const askedFor = (view: string, link: string): Asked | undefined =>
  read<Asked[]>(ASKED, []).find(a => a.view === view && a.link === link)
/** Their name or link, changed. */
export const keepAsker = (token: string, asker: { name: string; link: string }) =>
  write(
    ASKED,
    read<Asked[]>(ASKED, []).map(a => (a.token === token ? { ...a, ...asker } : a))
  )
/** Requests this device made with another name or link. */
export const alsoAsked = (view: string, token: string): Asked[] =>
  read<Asked[]>(ASKED, []).filter(a => a.view === view && a.token !== token)
export const signedOn = (token: string): Signed | undefined => read<Signed[]>(SIGNED, []).find(s => s.token === token)

/** The key in the address, taken out of it once this device has kept it. */
const keyFromAddress = (keep: (key: string) => boolean): string | undefined => {
  const key = window.location.hash.slice(1)
  if (!/^[\w-]{20,64}$/.test(key)) return undefined
  if (keep(key)) window.history.replaceState(null, '', window.location.pathname + window.location.search)
  return key
}

export const askerKey = (page: {
  view: { route: string }
  token: string
  name: string
  link: string
}): string | undefined => {
  const { token, name, link, view } = page
  const others = () => read<Asked[]>(ASKED, []).filter(a => a.token !== token)
  return (
    keyFromAddress(key => write(ASKED, [{ view: view.route, token, key, name, link }, ...others()])) ??
    read<Asked[]>(ASKED, []).find(a => a.token === token)?.key
  )
}

export const signerKey = (id: number): string | undefined => {
  const kept = read<Signed[]>(SIGNED, [])
  return (
    keyFromAddress(key =>
      write(SIGNED, [{ ...kept.find(s => s.key === key), id, key }, ...kept.filter(s => s.key !== key)])
    ) ?? kept.find(s => s.id === id)?.key
  )
}
export const keepSigned = (signed: Signed) =>
  write(SIGNED, [signed, ...read<Signed[]>(SIGNED, []).filter(s => s.id !== signed.id)])
/** The letterhead and the drawn name last used on this device, for whoever signs more than one letter. */
export const letterhead = (): Partial<Said> => read<Partial<Said>>(LETTERHEAD, {})
export const keepLetterhead = ({ letter, ink }: Said) => write(LETTERHEAD, { letter, ink })
/** The name last signed with on this device, or the one they asked with for themselves. */
export const signerName = ({ route, about }: { route: string; about: string }): string =>
  read<Signed[]>(SIGNED, []).find(s => s.name)?.name ?? (about === 'PERSON' ? askedOn(route)?.name : undefined) ?? ''
/** Their name, corrected. */
export const keepName = (id: number, name: string) =>
  write(
    SIGNED,
    read<Signed[]>(SIGNED, []).map(s => (s.id === id ? { ...s, name } : s))
  )
/** What this device said about somebody else's letter. */
export const vouchedWith = (id: number): Signed | undefined => read<Signed[]>(SIGNED, []).find(s => s.id === id)
/** The link an answer came in on. */
export const tokenOf = (id: number): string | undefined => read<Signed[]>(SIGNED, []).find(s => s.id === id)?.token
export const sentOn = (id: number): boolean => !!read<Signed[]>(SIGNED, []).find(s => s.id === id)?.sent
export const keepSent = (id: number) =>
  write(
    SIGNED,
    read<Signed[]>(SIGNED, []).map(s => (s.id === id ? { ...s, sent: true } : s))
  )
export const forgetSigned = (id: number) =>
  write(
    SIGNED,
    read<Signed[]>(SIGNED, []).filter(s => s.id !== id)
  )

const draftName = (token: string) => `lt_draft_${token}`
export const draftOf = (token: string): Draft => read<Draft>(draftName(token), {})
export const keepDraft = (token: string, draft: Draft) => write(draftName(token), draft)
export const dropDraft = (token: string) => {
  try {
    localStorage.removeItem(draftName(token))
  } catch {
    /* nothing was kept */
  }
}

export const makeKey = (): string =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('')
