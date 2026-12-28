import axios from '../axiosInstance'
import { checkAuth } from '../utils/authUtils'
import type { Piece, RequestPage } from './types'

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
  link: string
): Promise<{ token: string; key: string }> =>
  signedInOrOut(async () => (await axios.post('/api/testimonial-requests', { view, name, link })).data)

/** The same link from now on for this name and link. Refused once somebody has answered. */
export const changeAsker = async (
  token: string,
  key: string,
  name: string,
  link: string
): Promise<{ name: string; link: string }> =>
  (await axios.put(`/api/testimonial-requests/${token}`, { name, link }, { headers: { [KEY_HEADER]: key } })).data

export const answersFor = async (token: string, key: string): Promise<Piece[]> =>
  (await axios.get(`/api/testimonial-requests/${token}/answers`, { headers: { [KEY_HEADER]: key } })).data.answers

export interface Said {
  words: string
  name: string
  stars?: number
}

/** `about` is the link the signer was shown, so nobody signs for another one. */
export const sendAnswer = async (
  token: string,
  key: string,
  answer: Said & { videoUrl?: string; about: string }
): Promise<number> =>
  signedInOrOut(
    async () =>
      (
        await axios.post(`/api/testimonial-requests/${token}/answers`, answer, {
          headers: { [KEY_HEADER]: key },
          timeout: 30000
        })
      ).data.claim.id
  )

export const correctAnswer = async (id: number, key: string, said: Said) =>
  signedInOrOut(() =>
    axios.post(`/api/claims/${id}/correction`, said, { headers: { [KEY_HEADER]: key }, timeout: 30000 })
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

export const addTo = async (id: number, key: string, addition: Addition) => {
  await axios.post(`/api/claims/${id}/additions`, addition, { headers: { [KEY_HEADER]: key }, timeout: 30000 })
}

export const requestAgain = async (view: string, token: string): Promise<RequestPage> =>
  (await axios.get(`/api/request-views/${view}/${token}`)).data

export const pieceAgain = async (view: string, id: number): Promise<Piece> =>
  (await axios.get(`/api/request-views/${view}/${id}`)).data.piece

export const takeDown = async (id: number, key: string) => {
  await axios.delete(`/api/claims/${id}`, { headers: { [KEY_HEADER]: key } })
}
