import { BACKEND_BASE_URL } from './settings'

// Where public/badge.js reads claims when the tag names no other place.
const BADGE_HOME = 'https://live.linkedtrust.us'
const origin = () => window.location.origin

/** The <linked-badge> web component, the same one linkedtrust.us uses. */
export const badgeCode = (claimId: number | string) => {
  const from = BACKEND_BASE_URL === BADGE_HOME ? '' : ` api-base="${BACKEND_BASE_URL}"`
  return `<script src="${origin()}/badge.js" defer></script>\n<linked-badge claim-id="${claimId}" layout="row"${from}></linked-badge>`
}

/** The badge for sites that do not allow scripts. */
export const badgeFrame = (claimId: number | string) =>
  `<iframe src="${origin()}/embed/${claimId}" width="600" height="180" frameborder="0" style="border:none;max-width:100%"></iframe>`
