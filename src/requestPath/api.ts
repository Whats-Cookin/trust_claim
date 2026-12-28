import axios from '../axiosInstance'
import { checkAuth } from '../utils/authUtils'
import type { Piece } from './types'

const KEY_HEADER = 'x-lt-request-key'

/** What went wrong, for the person: the server's own words, and which box they are about. */
export interface Problem {
  error: string
  field?: string
}
export const problemOf = (err: any, otherwise: string): Problem => {
  const data = err?.response?.data
  if (err?.response?.status === 429) return { error: 'Too many tries from here. Wait a few minutes and try again.' }
  return data?.error && err.response.status < 500 ? { error: data.error, field: data.field } : { error: otherwise }
}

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

export const answersFor = async (token: string, key: string): Promise<Piece[]> =>
  (await axios.get(`/api/testimonial-requests/${token}/answers`, { headers: { [KEY_HEADER]: key } })).data.answers

export const sendAnswer = async (
  token: string,
  key: string,
  answer: { words: string; name: string; videoUrl?: string; stars?: number }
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

export const addTo = async (
  id: number,
  key: string,
  addition: { videoUrl: string } | { link: string } | { signIn: true }
) => {
  await axios.post(`/api/claims/${id}/additions`, addition, { headers: { [KEY_HEADER]: key }, timeout: 30000 })
}

export const pieceAgain = async (view: string, id: number): Promise<Piece> =>
  (await axios.get(`/api/request-views/${view}/${id}`)).data.piece

export const takeDown = async (id: number, key: string) => {
  await axios.delete(`/api/claims/${id}`, { headers: { [KEY_HEADER]: key } })
}
