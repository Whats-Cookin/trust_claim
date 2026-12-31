---
name: ux-design
description: The design and copy rules for LinkedTrust pages shown to people who have never seen the app — endorsement, testimonial and invite pages (/t/, /e/). Use before building or changing any such page; it carries the approved layout, palette, copy voice and the review that has to happen before shipping.
---

# Pages for strangers

The person opening the link was asked for a favour. They have no account, no
patience, and no interest in the product. The page has one job: get their words.

## Do not invent a layout

The approved design already exists. Copy it, don't reinterpret it:

- `src/components/Testimonial/Stable.tsx` — `/t/:token`, the frozen original
- `src/components/EndorseRequest/index.tsx` — `/e/:claimId`, the open version

New page of this kind = copy one of those and change what it fetches. Layout and
design direction come from a human, never from the model.

## The shell

One centred card on a grey ground, no app chrome — no Navbar, no Sidebar. Add the
route prefix to `isInvitePage` in `src/App.tsx` so the chrome stays off.

```
maxWidth: 720            one column, always, at every width
bgcolor #F5F7FA ground, #fff card, 4px #00b2e5 top border
borderRadius 14/18px, px 2.5/5, py 3.5/4.5
logo + "LinkedTrust" wordmark at the top, 30px
```

Tokens (`EndorseRequest/index.tsx:21-27`):
`ink #1B2430` · `muted #6B7684` · `rule #E6E9EE` · `ground #F5F7FA` ·
`tint #FAFBFC` · `accent #00b2e5` · serif `'Literata', Georgia, serif`

Their words are set in the serif at 16.5px; everything the app says is sans.
Quotes and claims sit in a left-border block, never a nested Card.

Full-width MUI form pages (`Endorse`, `EndorseInvite`) are the *old* surface.
Never point a shared link at them: at 1600px their selects, date inputs and video
frames stretch to 1500px and the page reads as a database form.

## Copy

Friendly, second person, a question. "Can you add your endorsement?" — not
"Endorse this claim", not "You were asked for an endorsement".

- Say who is asking, by name, from `claim.edges[label=source].endNode.name`
- Ask for little: "Two or three sentences is plenty."
- Never write "(Required)" in a label. Required-ness shows up as small red helper
  text only after they skip it.
- No jargon on a stranger's page: no "Effective Date", no "howKnown", no
  "sourceURI", no "subject URI".
- Dates: small muted text, prefilled, and only editable if they click "Change".
  Format with `timeZone: 'UTC'` — a stored UTC instant renders a day early for
  every visitor in the Americas otherwise.
- Say what happens to what they write: public, under their name, removable by
  email, no questions asked.

## What every such page must have

- **Sign-in that is optional and visible.** `QuickAuth mode='inline'`, Google
  plus the 🦋 Bluesky handle field. It belongs next to the signature, not in the
  header. Signing in fills in their name and link
  (`getIdentityHints`/`setIdentityHints` in `src/utils/authUtils.ts`) and lets
  them edit or delete later. Sending works either way, and the page says so.
- **Video.** `PlatformFeedbackVideoSection compact` with
  `autoOpenCamera={false}` — opening a camera unprompted is hostile in an in-app
  browser. Copy: "Live words are the strongest. Record a short video?"
- **Words or video is enough.** Never require the textarea when a video is
  offered as an alternative.
- **Nothing else required.** No website, no date, no "how do you know" — these
  pages post `howKnown: 'FIRST_HAND'`, because the person was there.
- **Draft saved to localStorage** (words + video + stars), every access wrapped
  in try/catch. In-app browsers kill the tab mid-sentence; uploaded footage
  orphaned from its words is worse than no footage.
- **A send that already happened shows what they sent**, not a blank form, with
  "Write another" as the way out.
- **One link, many people.** No per-person token in a shareable page; everything
  renders from the claim.

## Review before shipping

See `/home/ubuntu/ux.md`. A separate subagent walks **every step as the user** —
anonymous, cold, on a phone and on a wide monitor — before code and again before
deploy. Give it the real API response shape, because half the defects are fields
the API never returns rendering as empty strings ("Created by: , September 27").

Two people use a request: the one who asks and the one who answers. Walk both, and the handoff:

- Copy the link and open it in the asker's own browser, then in one that has never seen the site. Both open the
  page where the other person writes. The asker's own page has another address.
- One link on the asker's page is the one to send. It stays on top after answers come in: a business sends it to
  every customer.
- `python scripts/walk-request-path.py` does this for each view, on a phone and a computer. Run it, then have
  subagents use the pages as the personas, told nothing about the project.

Then prove it with the `verify-live` skill. Deployed means `deploy.log` says `live:` with your commit.
