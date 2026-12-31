// What the server puts in the page (trust_claim_backend src/api/requestViews.ts, src/lib/piece.ts, src/views).

export interface View {
  route: string
  stars: boolean
  /** Its answers are letters. */
  letter?: boolean
  /** Whoever asks can ask for words only. */
  withoutStars?: object
  /** Routes of views a person may take for this one. */
  kin?: string[]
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
    messageWithFile?: string
    tell: string
    one: string
    many: string
    yourself: string
    /** The same page for whoever writes, when they can start it themselves. */
    author?: {
      asking: string
      writing: string
      steps: { icon: string; text: string }[]
      name: string
      link: string
      linkHint: string
      linkWrong: string
      button: string
    }
  }
}

export interface Crop {
  x: number
  y: number
  zoom: number
  originX: number
  originY: number
}

export interface PagePicture {
  src: string
  width: number
  height: number
  /** The words on the page. */
  text: string
}
/** The boxes of a letter written here. */
export interface Sheet {
  heading: string
  org: string
  place: string
  web: string
  mail: string
  greeting: string
  closing: string
  title: string
  logo: string | null
}
export interface Letter {
  pdf: string
  filename: string
  /** before: it was on the PDF when it came. */
  signature: 'drawn' | 'typed' | 'before'
  ink: string | null
  /** Null when it came as a PDF; then it has pages. */
  sheet: Sheet | null
  pages: PagePicture[]
}
/** What the person who asked put with their request: a PDF to sign, or words to start from. */
export type RequestDocument = { name: string; digest: string } & (
  | { kind: 'pdf'; src: string; pages: PagePicture[]; signedInside: boolean }
  | { kind: 'text'; text: string }
)

export interface Piece {
  id: number
  address: string
  record: string
  words: string
  stars: number | null
  name: string
  link: string | null
  linkFrom: 'signer' | 'letter' | null
  signIns: { with: string; link: string | null }[]
  emails: { domain: string; shared: boolean; when: string }[]
  drawnName: string | null
  on: { name: string; link: string }
  when: string
  signed: string
  video: { url: string; still: string; seconds: number | null; ratio: number | null; crop?: Crop } | null
  photo: string | null
  letter: Letter | null
  /** Its author signed it elsewhere and not here. */
  unsigned: boolean
  vouches: {
    id: number
    name: string
    words: string
    when: string
    record: string
    signedInWith: { with: string; link: string | null } | null
  }[]
  facts: { words: string; page: string; record: string; read: string }[]
  picture: string
}

export interface RequestPage {
  page: 'request'
  view: View
  /** The asker's own page. Otherwise it is the link they send. */
  mine: boolean
  token: string
  name: string
  link: string
  expired: boolean
  document: RequestDocument | null
  /** The PDF has its page already, and its author has not signed it here. */
  unsigned: { by: string } | null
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
