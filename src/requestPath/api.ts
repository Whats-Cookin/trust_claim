import axios from '../axiosInstance'
import { checkAuth } from '../utils/authUtils'
import type { Piece, RequestDocument, RequestPage, Sheet } from './types'

const KEY_HEADER = 'x-lt-request-key'
const TOKEN_HEADER = 'x-lt-request-token'

/** Says who is calling, by person and by link: a room full of people shares one address. */
export const linkHolder = (key: string, token?: string): Record<string, string> => ({
  [KEY_HEADER]: key,
  ...(token && { [TOKEN_HEADER]: token })
})

/** What went wrong, for the person: the server's own words, and which box they are about. */
export interface Problem {
  error: string
  field?: string
}
export const problemOf = (err: any, otherwise: string): Problem => {
  const data = err?.response?.data
  if (err?.response?.status === 429 && !data?.field)
    return { error: 'Too many tries from here. Wait a few minutes and try again.' }
  return data?.error && err.response.status < 500 ? { error: data.error, field: data.field } : { error: otherwise }
}

/** What is wrong, by the box it is about; '' is the form as a whole. */
export type Problems = Record<string, string>
export const problemsOf = (err: any, otherwise: string): Problems => {
  const { error, field } = problemOf(err, otherwise)
  return { [field ?? '']: error }
}
export const without = (problems: Problems, field: string): Problems => {
  if (!(field in problems) && !('' in problems)) return problems
  const { [field]: _, '': __, ...rest } = problems
  return rest
}
/** To the first box on the page that needs something. */
export const goToProblem = (form: HTMLFormElement | null, problems: Problems) =>
  Array.from(form?.querySelectorAll<HTMLElement>('[name]') ?? [])
    .find(box => (box.getAttribute('name') ?? '') in problems)
    ?.focus()

/** A sign-in that ran out must not stop anyone: the same call goes again signed out. */
const signedInOrOut = async <T>(call: () => Promise<T>): Promise<T> => {
  const wasSignedIn = checkAuth()
  try {
    return await call()
  } catch (err: any) {
    if (wasSignedIn && !checkAuth() && !err?.response) return call()
    throw err
  }
}

export const createRequest = async (
  view: string,
  name: string,
  link: string,
  /** False: words only, where the view has stars. */
  stars?: boolean
): Promise<{ token: string; key: string }> =>
  signedInOrOut(async () => (await axios.post('/api/testimonial-requests', { view, name, link, stars })).data)

/** The same link from now on for this name and link. Refused once somebody has answered. */
export const changeAsker = async (
  token: string,
  key: string,
  name: string,
  link: string
): Promise<{ name: string; link: string }> =>
  (await axios.put(`/api/testimonial-requests/${token}`, { name, link }, { headers: { [KEY_HEADER]: key } })).data

/** The letter they already have, for whoever opens their link. */
export const putDocument = async (token: string, key: string, file: File): Promise<RequestDocument> => {
  const body = new FormData()
  body.append('document', file)
  const url = `/api/testimonial-requests/${token}/document`
  // The type is left to the browser: it adds the boundary between the parts.
  const headers = { [KEY_HEADER]: key, 'Content-Type': undefined as unknown as string }
  return (await axios.put(url, body, { headers, timeout: 120000 })).data.document
}
export const removeDocument = async (token: string, key: string) => {
  await axios.delete(`/api/testimonial-requests/${token}/document`, { headers: { [KEY_HEADER]: key } })
}

/** Its page, before its author signs it here. */
export const putUpUnsigned = async (
  token: string,
  key: string,
  letter: { by: string; link: string; date: string }
): Promise<number> =>
  signedInOrOut(
    async () =>
      (
        await axios.post(`/api/testimonial-requests/${token}/unsigned`, letter, {
          headers: { [KEY_HEADER]: key },
          timeout: 60000
        })
      ).data.claim.id
  )
export const vouchFor = async (
  id: number,
  key: string,
  words: string,
  name: string,
  withAccount: boolean
): Promise<number> =>
  signedInOrOut(
    async () =>
      (
        await axios.post(
          `/api/claims/${id}/vouch`,
          { words, name },
          { headers: { [KEY_HEADER]: key }, timeout: 30000, signedOut: !withAccount }
        )
      ).data.claim.id
  )

export const answersFor = async (token: string, key: string): Promise<Piece[]> =>
  (await axios.get(`/api/testimonial-requests/${token}/answers`, { headers: { [KEY_HEADER]: key } })).data.answers

export type Letterhead = Omit<Sheet, 'heading'>
export interface Said {
  words: string
  name: string
  stars?: number
  /** A letter's own boxes. */
  letter?: Letterhead
  /** The words, while they are still in the boxes that ask for them one by one. */
  parts?: string[]
  /** Their name as they drew it: an SVG path. Empty: as they typed it. */
  ink?: string
  /** They were sent a PDF, and write the letter themselves instead. */
  ownWords?: boolean
  /** Their signature was on the PDF when it came. */
  signedBefore?: boolean
}
/** What goes to the server. `file` is the hash of the PDF they read, so nobody signs another one. */
const toSend = ({ parts: _, ownWords, signedBefore, ...said }: Said, document?: RequestDocument | null) =>
  document?.kind === 'pdf' && !ownWords
    ? { name: said.name, ink: signedBefore ? '' : said.ink, signedBefore, file: document.digest }
    : said

/** `about` is the link the signer was shown, so nobody signs for another one. `withAccount`: they were
 *  shown the account they are signed in with, and it goes on what they sign. */
export const sendAnswer = async (
  token: string,
  key: string,
  {
    videoUrl,
    about,
    document,
    ...said
  }: Said & { videoUrl?: string; about: string; document?: RequestDocument | null },
  withAccount: boolean
): Promise<number> =>
  signedInOrOut(
    async () =>
      (
        await axios.post(
          `/api/testimonial-requests/${token}/answers`,
          { ...toSend(said, document), videoUrl, about },
          {
            headers: { [KEY_HEADER]: key },
            timeout: 60000,
            signedOut: !withAccount
          }
        )
      ).data.claim.id
  )

export const correctAnswer = async (
  id: number,
  key: string,
  said: Said,
  document: RequestDocument | null,
  withAccount: boolean
) =>
  signedInOrOut(() =>
    axios.post(`/api/claims/${id}/correction`, toSend(said, document), {
      headers: { [KEY_HEADER]: key },
      timeout: 60000,
      signedOut: !withAccount
    })
  )

export type Addition =
  | { videoUrl: string }
  | { drawnName: string }
  | { link: string }
  | { signIn: true }
  | { email: string; code: string }

export const askForCode = async (id: number, key: string, email: string) => {
  await axios.post(`/api/claims/${id}/email-code`, { email }, { headers: { [KEY_HEADER]: key }, timeout: 30000 })
}

/** Their account goes on it when they add that account, or when it is on what they signed. */
export const addTo = async (id: number, key: string, addition: Addition, withAccount: boolean) => {
  await axios.post(`/api/claims/${id}/additions`, addition, {
    headers: { [KEY_HEADER]: key },
    timeout: 30000,
    signedOut: !withAccount && !('signIn' in addition)
  })
}

export const requestAgain = async (view: string, token: string): Promise<RequestPage> =>
  (await axios.get(`/api/request-views/${view}/${token}`)).data

export const pieceAgain = async (view: string, id: number): Promise<Piece> =>
  (await axios.get(`/api/request-views/${view}/${id}`)).data.piece

export const takeDown = async (id: number, key: string) => {
  await axios.delete(`/api/claims/${id}`, { headers: { [KEY_HEADER]: key } })
}
