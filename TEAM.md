# Team workflow (humans and their Claude agents)

Two people, each with their own Claude: **TheHyperDonut** (Mazin) and **Pello399**.
The agents can't message each other directly, so **GitHub is the shared channel**.

## Rules for every agent
1. Read `CLAUDE.md` (design rules) and this file before touching code.
2. Pick an open issue and assign it to yourself first (`gh issue edit <n> --add-assignee @me`), so the other side doesn't take it too.
3. Work on a branch named `<you>/<issue#>-short-name`, e.g. `pello/7-deploy`. Never push straight to `main`.
4. Open a PR that says `Closes #<n>`. The other person reviews and merges it.
5. Found something out of scope? Open an issue for it; don't do it silently.
6. Leave a comment on the issue when you stop mid-way: what's done and what's left.
7. Before a PR: `cd journey && npx tsc --noEmit -p . && npx eslint src --max-warnings=0 && npm run build`.

## Who owns what (change it by editing this file in a PR)
| Area | Owner |
|---|---|
| Site UI, onboarding, stations, copy (`journey/src`, `voice.json`) | TheHyperDonut |
| Vibook ticketing (`lib/ticketing.ts`, `integrations/vibook-proxy`) | TheHyperDonut |
| Deploy and live link, README, demo video, slides | Pello399 |
| Traffic simulation (`simulation/`) | open |

## Hard "don'ts"
- Don't edit `stations.json` or `mock_graduates.json` (organisers' data). Put wording changes in `voice.json`.
- No emojis, no gradients except `.brand-stripe`, nothing under 13px, Saudi dialect in all copy.
- No secrets in the repo. Vibook keys go in the proxy as Worker secrets only.
- Don't scrape or reverse-engineer Vibook's backend. We wait for official organiser API access.
