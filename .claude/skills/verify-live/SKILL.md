---
name: verify-live
description: How to verify a change to this frontend really works on live.linkedtrust.us — build, deploy, and prove it with curl against the real API instead of reasoning about it. Use before claiming any page, link, upload, or endpoint works, and whenever a user reports something broken on the live site.
---

# Verify it on live, don't reason about it

No claim ships on inference. Every statement about behaviour comes from a command
run in this session, quoted.

## Build and deploy

```bash
./node_modules/.bin/tsc --noEmit && yarn lint && npx vitest run   # what GitHub checks
git push origin HEAD:dev && git push origin HEAD:main                                         # THIS is what makes it live
tail /data/deploy/deploy.log                                      # "live: backend …, frontend …"
```

The server deploys `main` when its checks pass, a few minutes after the push. Until the log says so, the user is
looking at the old bundle. Confirm what is deployed:

```bash
ls -la /var/www/trust_claim/index.html                       # deploy timestamp
grep -rl "some copy from the change" /var/www/trust_claim/assets/  # the string is in the bundle
```

TLS terminates upstream (Proxmox); this VM has nginx on :80 only. `dist/` in the
backend is stale — the backend runs from `build/`.

## Prove a page exists

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://live.linkedtrust.us/e/124858
```

A React SPA answers 200 for every path, so 200 means only "index.html served".
The real check is that the route is in the deployed bundle (grep above) plus
the page's data call succeeding (below).

## Prove the data the page renders

Fetch exactly what the component fetches and look at the keys, not at what you
expect to be there:

```bash
curl -s https://live.linkedtrust.us/api/claims/124858 | python3 -m json.tool | head -40
```

Real example that mattered: `GET /api/claims/:id` returns only
`{success, claim, images}`. There is **no `claimData`**, so `issuer_name`,
`subject_name` and `claimName` are permanently `''` in the UI, and every headline
depending on them is dead code. Names live in `claim.edges[]`:

```bash
curl -s https://live.linkedtrust.us/api/claims/124858 | python3 -c "
import json,sys
c=json.load(sys.stdin)['claim']
for e in c['edges']: print(e['label'], '->', (e.get('endNode') or {}).get('name'))
"
# source -> Golda Velez      (who is asking)
# subject -> workers.vc      (readable subject name)
```

## Prove media URLs resolve

Image and video URLs are 302 redirects to Backblaze. Follow them:

```bash
curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" https://live.linkedtrust.us/api/images/242
curl -sL -o /dev/null -w "%{http_code} %{content_type} %{size_download}\n" https://live.linkedtrust.us/api/images/242
# 200 image/png 597011  → it really renders
```

## Prove an anonymous visitor can do it

Most of these pages are used by people with no account. Test as that person —
no token at all:

```bash
ffmpeg -f lavfi -i testsrc=duration=1:size=128x96:rate=10 -y /tmp/t.webm
curl -s -X POST https://live.linkedtrust.us/api/video/upload \
  -F "video=@/tmp/t.webm;type=video/webm"
# {"success":true,"videoUrl":".../videos/anonymous/...webm"} → anonymous upload works
```

Check the route's guard in the backend before blaming the client:

```bash
grep -n "app.post\|app.get" /data/trust_claim_backend/src/index.ts | grep -i "video\|claims"
# optionalToken = anonymous allowed; verifyToken = login required
```

Probe auth without creating junk accounts on production:

```bash
curl -s -o /dev/null -w "%{http_code}\n" -X POST https://live.linkedtrust.us/auth/login \
  -H 'Content-Type: application/json' -d '{"email":"nosuch@example.com","password":"xxxxxxxx"}'
# 401 → the endpoint is alive and rejecting properly
```

Never POST a signup to live to "see if it works".

## Prove the request pages work for both people

/endorsement, /testimonial, /testimonial-nonprofit and /letter: `scripts/walk-request-path.py`, usage in its first
lines. It asks, opens every link the page offers as each person, signs, comes back, and deletes what it signed.

## Client-side failures the server can't show you

When the API is provably fine and the browser still fails, read the client path:

- `src/axiosInstance/index.ts` has `timeout: 10000`. Anything slow needs its own
  timeout — `VideoRecorder` passes `timeout: 120000` for exactly this reason.
- `localStorage` throws in some privacy modes; every read/write in this codebase
  is wrapped in try/catch and must stay that way.
- A preview that never appears while the save works is a render filter, not an
  upload bug (real case: `imageUploading.tsx` appended each saved item to
  `hiddenMedia`, and the list below skipped anything in `hiddenMedia`).

Before answering a client-side report, ask for the page URL, whether they were
signed in, and the exact on-screen error. Do not guess the failure mode.

## Reporting

State what the command showed, including line references
(`src/components/EndorseRequest/index.tsx:212`). If something was not tested,
say so plainly. "Deployed" means `deploy.log` says `live:` with your commit.
