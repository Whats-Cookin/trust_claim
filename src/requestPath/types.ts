// What the server puts in the page (trust_claim_backend src/api/requestViews.ts, src/lib/piece.ts, src/views).

export interface View {
  route: string
  stars: boolean
  about: 'PERSON' | 'ORGANIZATION'
  look: { paper: string; panel: string; mark: string; tile: string }
  words: {
    title: string
    titleWord: string
    line: string
    steps: { icon: string; text: string }[]
    name: string
    link: string
    linkHint: string
    linkWrong: string
    asked: string
    write: string
    subject: string
    message: string
    tell: string
    one: string
    many: string
  }
}

export interface Crop {
  x: number
  y: number
  zoom: number
  originX: number
  originY: number
}

export interface Piece {
  id: number
  address: string
  record: string
  words: string
  stars: number | null
  name: string
  link: string | null
  signIns: { with: string; link: string | null }[]
  emails: { domain: string; shared: boolean; when: string }[]
  drawnName: string | null
  on: { name: string; link: string }
  when: string
  video: { url: string; still: string; seconds: number | null; ratio: number | null; crop?: Crop } | null
  photo: string | null
  picture: string
}

export interface RequestPage {
  page: 'request'
  view: View
  token: string
  name: string
  link: string
  expired: boolean
}

export type Page =
  | { page: 'ask'; view: View; example: Piece | null }
  | RequestPage
  | { page: 'piece'; view: View; piece: Piece; emailCodes: boolean }
  | { page: 'gone'; view: View }

declare global {
  interface Window {
    /** Set by the server on the pages of the request path. */
    __REQUEST_PAGE__?: Page
  }
}
